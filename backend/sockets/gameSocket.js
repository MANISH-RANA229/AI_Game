// ============================================================
// gameSocket.js — Socket.io real-time event handlers
// Handles all live communication for Scribble & Dumb Charades
// ============================================================
//
// Usage in server.js:
//   const io = new Server(server, { cors: corsOptions });
//   require('./sockets/gameSocket')(io);
// ============================================================

const {
    getRecordByKey,
    updateData,
    deleteData,
    generateId,
    getCurrentTimestamp,
} = require('../utils/fileStorage');

const { updateUserStats } = require('../controllers/userController');
const jwt = require('jsonwebtoken');

const ROOMS_FILE = 'rooms';
const GAMES_FILE = 'games';

// ──────────────────────────────────────────────────────────────
// In-memory maps (volatile, reset on restart)
// ──────────────────────────────────────────────────────────────

/** socketId → { userId, username, roomId } */
const connectedUsers = new Map();

/** roomId → intervalId (for the 1-second timer tick) */
const activeTimers = new Map();

/** roomId → { word/movie, guessedUsers: Set, startTime } */
const roundState = new Map();

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────

/** Find the socket ID for a given userId */
const socketIdForUser = (userId) => {
    for (const [sid, info] of connectedUsers.entries()) {
        if (info.userId === userId) return sid;
    }
    return null;
};

/** Stop and remove a room's timer */
const clearRoomTimer = (roomId) => {
    if (activeTimers.has(roomId)) {
        clearInterval(activeTimers.get(roomId));
        activeTimers.delete(roomId);
    }
};

/** Pick a random element from an array */
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ──────────────────────────────────────────────────────────────
// Exported initialiser
// ──────────────────────────────────────────────────────────────

module.exports = (io) => {
    // ──────────────────────────────────────────────────────────────
    // Authentication Middleware
    // ──────────────────────────────────────────────────────────────
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error('Authentication error: No token provided'));

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key_123');
            socket.user = decoded;
            next();
        } catch (err) {
            console.error('[gameSocket] Auth error:', err.message);
            next(new Error('Authentication error: Invalid or expired token'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`⚡ Socket connected: ${socket.id} (Auth: ${socket.user.username})`);

        // ========================================================
        // CONNECTION EVENTS
        // ========================================================

        /**
         * 'user-connected'
         * Client sends this right after connecting.
         * Data: We ignore client data for identity and use socket.user from JWT.
         */
        socket.on('user-connected', () => {
            try {
                // Trust the decoded JWT instead of strictly client input
                const userId = socket.user.userId;
                const username = socket.user.username;

                connectedUsers.set(socket.id, { userId, username, roomId: null });
                console.log(`👤 User connected: ${username} (${userId}) mapped to socket ${socket.id}`);

                // Let everyone know a new user is online
                io.emit('user-connected', {
                    userId,
                    username,
                    timestamp: getCurrentTimestamp(),
                });
            } catch (err) {
                console.error('[gameSocket] user-connected error:', err.message);
            }
        });

        /**
         * 'disconnect' (built-in Socket.io event)
         * Fires automatically when the client drops.
         */
        socket.on('disconnect', async (reason) => {
            try {
                const userInfo = connectedUsers.get(socket.id);
                if (!userInfo) return;

                const { userId, username, roomId } = userInfo;
                console.log(`🔌 User disconnected: ${username} (${userId}) — ${reason}`);

                // If they were in a room, remove them
                if (roomId) {
                    const room = await getRecordByKey(ROOMS_FILE, roomId);
                    if (room) {
                        room.players = room.players.filter((id) => id !== userId);

                        if (room.players.length === 0) {
                            // Room empty → clean up
                            clearRoomTimer(roomId);
                            roundState.delete(roomId);
                            await deleteData(ROOMS_FILE, roomId);
                            console.log(`🗑️  Room ${roomId} deleted (empty after disconnect)`);
                        } else {
                            // Reassign host if needed
                            if (room.hostId === userId) {
                                room.hostId = room.players[0];
                            }
                            room.updatedAt = getCurrentTimestamp();
                            await updateData(ROOMS_FILE, roomId, room);

                            // Tell remaining players
                            io.to(roomId).emit('player-left', {
                                userId,
                                username,
                                players: room.players,
                                hostId: room.hostId,
                                timestamp: getCurrentTimestamp(),
                            });
                        }
                    }
                }

                // Broadcast globally
                io.emit('user-disconnected', {
                    userId,
                    username,
                    timestamp: getCurrentTimestamp(),
                });

                connectedUsers.delete(socket.id);
            } catch (err) {
                console.error('[gameSocket] disconnect error:', err.message);
            }
        });

        // ========================================================
        // ROOM EVENTS
        // ========================================================

        /**
         * 'join-room'
         * Data: { roomId, userId, username }
         */
        socket.on('join-room', async (data) => {
            try {
                const { roomId, userId, username } = data;
                if (!roomId || !userId) return;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) {
                    return socket.emit('error-message', { message: 'Room not found.' });
                }
                if (room.status !== 'waiting') {
                    return socket.emit('error-message', { message: 'Room is not accepting players.' });
                }
                if (room.players.length >= room.maxPlayers) {
                    return socket.emit('error-message', { message: 'Room is full.' });
                }

                // Join the Socket.io room
                socket.join(roomId);

                // Track which room this socket is in
                const info = connectedUsers.get(socket.id);
                if (info) info.roomId = roomId;

                // Add to persistent room data if not already present
                if (!room.players.includes(userId)) {
                    room.players.push(userId);
                    room.updatedAt = getCurrentTimestamp();
                    await updateData(ROOMS_FILE, roomId, room);
                }

                console.log(`📥 ${username} joined room ${roomId}`);

                // Notify everyone in the room
                io.to(roomId).emit('player-joined', {
                    userId,
                    username,
                    players: room.players,
                    timestamp: getCurrentTimestamp(),
                });

                // Send full room state to the joiner
                socket.emit('room-updated', { room });
            } catch (err) {
                console.error('[gameSocket] join-room error:', err.message);
                socket.emit('error-message', { message: 'Failed to join room.' });
            }
        });

        /**
         * 'leave-room'
         * Data: { roomId, userId }
         */
        socket.on('leave-room', async (data) => {
            try {
                const { roomId, userId } = data;
                if (!roomId || !userId) return;

                socket.leave(roomId);

                const info = connectedUsers.get(socket.id);
                if (info) info.roomId = null;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) return;

                room.players = room.players.filter((id) => id !== userId);

                if (room.players.length === 0) {
                    clearRoomTimer(roomId);
                    roundState.delete(roomId);
                    await deleteData(ROOMS_FILE, roomId);
                    console.log(`🗑️  Room ${roomId} deleted (empty)`);
                    return;
                }

                if (room.hostId === userId) {
                    room.hostId = room.players[0];
                }
                room.updatedAt = getCurrentTimestamp();
                await updateData(ROOMS_FILE, roomId, room);

                const username = info ? info.username : userId;
                console.log(`📤 ${username} left room ${roomId}`);

                io.to(roomId).emit('player-left', {
                    userId,
                    username,
                    players: room.players,
                    hostId: room.hostId,
                    timestamp: getCurrentTimestamp(),
                });
            } catch (err) {
                console.error('[gameSocket] leave-room error:', err.message);
            }
        });

        /**
         * 'room-settings-updated'
         * Data: { roomId, newSettings }
         */
        socket.on('room-settings-updated', async (data) => {
            try {
                const { roomId, newSettings } = data;
                if (!roomId) return;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) return;

                room.settings = { ...room.settings, ...newSettings };
                room.updatedAt = getCurrentTimestamp();
                await updateData(ROOMS_FILE, roomId, room);

                io.to(roomId).emit('settings-changed', {
                    settings: room.settings,
                    timestamp: getCurrentTimestamp(),
                });
            } catch (err) {
                console.error('[gameSocket] room-settings-updated error:', err.message);
            }
        });

        // ========================================================
        // GAME START EVENTS
        // ========================================================

        /**
         * 'start-game'
         * Data: { roomId, gameType }
         */
        socket.on('start-game', async (data) => {
            try {
                const { roomId, gameType } = data;
                if (!roomId) return;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) return;

                room.status = 'playing';
                room.currentRound = 1;
                room.scores = {};
                room.players.forEach((pid) => { room.scores[pid] = 0; });

                // Select first drawer (scribble) or actor (charades)
                const selectedPlayer = pickRandom(room.players);
                if (gameType === 'scribble') {
                    room.currentDrawer = selectedPlayer;
                } else {
                    room.currentActor = selectedPlayer;
                }

                room.updatedAt = getCurrentTimestamp();
                await updateData(ROOMS_FILE, roomId, room);

                console.log(`🎮 Game started in room ${roomId} — type: ${gameType}`);

                io.to(roomId).emit('game-started', {
                    roomId,
                    gameType,
                    currentRound: room.currentRound,
                    totalRounds: room.settings.rounds,
                    selectedPlayer,
                    scores: room.scores,
                    timestamp: getCurrentTimestamp(),
                });

                // Tell the selected player their role
                const selectedSid = socketIdForUser(selectedPlayer);
                if (selectedSid) {
                    const eventName = gameType === 'scribble' ? 'select-drawer' : 'select-actor';
                    io.to(selectedSid).emit(eventName, {
                        message: gameType === 'scribble' ? 'You are the drawer!' : 'You are the actor!',
                        timestamp: getCurrentTimestamp(),
                    });
                }
            } catch (err) {
                console.error('[gameSocket] start-game error:', err.message);
            }
        });

        /**
         * 'game-paused'
         * Data: { roomId }
         */
        socket.on('game-paused', (data) => {
            try {
                const { roomId } = data;
                clearRoomTimer(roomId);
                io.to(roomId).emit('game-paused', { timestamp: getCurrentTimestamp() });
                console.log(`⏸️  Game paused in room ${roomId}`);
            } catch (err) {
                console.error('[gameSocket] game-paused error:', err.message);
            }
        });

        /**
         * 'game-resumed'
         * Data: { roomId }
         */
        socket.on('game-resumed', (data) => {
            try {
                const { roomId } = data;
                io.to(roomId).emit('game-resumed', { timestamp: getCurrentTimestamp() });
                console.log(`▶️  Game resumed in room ${roomId}`);
            } catch (err) {
                console.error('[gameSocket] game-resumed error:', err.message);
            }
        });

        // ========================================================
        // SCRIBBLE GAME EVENTS
        // ========================================================

        /**
         * 'word-selected'
         * Drawer has picked a word. Start the round timer.
         * Data: { roomId, word, wordDisplay }
         *   word        – the actual word (only kept server-side)
         *   wordDisplay – e.g. "_ _ _ _ _" for guessers
         */
        socket.on('word-selected', async (data) => {
            try {
                const { roomId, word, wordDisplay } = data;
                if (!roomId || !word) return;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) return;

                // Store round state in memory
                roundState.set(roomId, {
                    word: word.toLowerCase().trim(),
                    guessedUsers: new Set(),
                    startTime: Date.now(),
                });

                // Tell guessers the round has started (no word revealed)
                socket.broadcast.to(roomId).emit('round-started', {
                    wordDisplay,
                    currentRound: room.currentRound,
                    totalRounds: room.settings.rounds,
                    timestamp: getCurrentTimestamp(),
                });

                // Tell the drawer to begin
                socket.emit('start-drawing', {
                    word,
                    timestamp: getCurrentTimestamp(),
                });

                // Start 1-second timer ticks
                let remaining = room.settings.drawingTime || 60;
                clearRoomTimer(roomId); // safety

                const interval = setInterval(async () => {
                    remaining -= 1;
                    io.to(roomId).emit('timer-update', { remainingTime: remaining });

                    if (remaining <= 0) {
                        clearInterval(interval);
                        activeTimers.delete(roomId);
                        await endRound(io, roomId, 'time-up');
                    }
                }, 1000);

                activeTimers.set(roomId, interval);
            } catch (err) {
                console.error('[gameSocket] word-selected error:', err.message);
            }
        });

        /**
         * 'canvas-draw'
         * Real-time drawing data from the drawer.
         * Data: { roomId, x, y, x0, y0, color, size, tool }
         */
        socket.on('canvas-draw', (data) => {
            try {
                const { roomId, ...drawData } = data;
                if (!roomId) return;
                // Forward to everyone except the drawer
                socket.broadcast.to(roomId).emit('canvas-draw', drawData);
            } catch (err) {
                console.error('[gameSocket] canvas-draw error:', err.message);
            }
        });

        /**
         * 'canvas-clear'
         * Data: { roomId }
         */
        socket.on('canvas-clear', (data) => {
            try {
                const { roomId } = data;
                if (!roomId) return;
                socket.broadcast.to(roomId).emit('canvas-clear', {
                    timestamp: getCurrentTimestamp(),
                });
            } catch (err) {
                console.error('[gameSocket] canvas-clear error:', err.message);
            }
        });

        /**
         * 'guess-submitted'
         * A guesser submits a word guess (Scribble).
         * Data: { roomId, userId, username, guess }
         */
        socket.on('guess-submitted', async (data) => {
            try {
                const { roomId, userId, username, guess } = data;
                if (!roomId || !userId || !guess) return;

                const state = roundState.get(roomId);
                if (!state) return;

                // Show the guess in chat for everyone
                io.to(roomId).emit('guess-in-chat', {
                    userId,
                    username,
                    guess,
                    timestamp: getCurrentTimestamp(),
                });

                // Already guessed correctly?
                if (state.guessedUsers.has(userId)) return;

                // Check correctness
                const isCorrect = guess.toLowerCase().trim() === state.word;
                if (!isCorrect) return;

                // --- Correct guess! ---
                state.guessedUsers.add(userId);

                // Points decrease the longer it takes (simple formula)
                const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
                const points = Math.max(10, 100 - elapsed * 2);

                // Update room scores
                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (room) {
                    room.scores[userId] = (room.scores[userId] || 0) + points;
                    await updateData(ROOMS_FILE, roomId, room);
                }

                socket.emit('guess-correct', {
                    points,
                    message: `Correct! You earned ${points} points.`,
                    timestamp: getCurrentTimestamp(),
                });

                io.to(roomId).emit('correct-guess', {
                    userId,
                    username,
                    guessedCount: state.guessedUsers.size,
                    totalGuessers: room ? room.players.length - 1 : 0, // minus the drawer
                    timestamp: getCurrentTimestamp(),
                });

                // If every guesser got it right, end round early
                if (room && state.guessedUsers.size >= room.players.length - 1) {
                    clearRoomTimer(roomId);
                    await endRound(io, roomId, 'all-guessed');
                }
            } catch (err) {
                console.error('[gameSocket] guess-submitted error:', err.message);
            }
        });

        // ========================================================
        // CHARADES GAME EVENTS
        // ========================================================

        /**
         * 'movie-selected'
         * Actor picks a movie to act out.
         * Data: { roomId, movie }
         */
        socket.on('movie-selected', async (data) => {
            try {
                const { roomId, movie } = data;
                if (!roomId || !movie) return;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) return;

                // Store round state
                roundState.set(roomId, {
                    word: movie.toLowerCase().trim(),
                    guessedUsers: new Set(),
                    startTime: Date.now(),
                });

                // Only tell the actor the movie (private emit)
                socket.emit('start-acting', {
                    movie,
                    timestamp: getCurrentTimestamp(),
                });

                // Tell everyone else the round started (no movie shown)
                socket.broadcast.to(roomId).emit('round-started', {
                    currentRound: room.currentRound,
                    totalRounds: room.settings.rounds,
                    timestamp: getCurrentTimestamp(),
                });

                // Start timer
                let remaining = room.settings.timerDuration || 60;
                clearRoomTimer(roomId);

                const interval = setInterval(async () => {
                    remaining -= 1;
                    io.to(roomId).emit('timer-update', { remainingTime: remaining });

                    if (remaining <= 0) {
                        clearInterval(interval);
                        activeTimers.delete(roomId);
                        await endRound(io, roomId, 'time-up');
                    }
                }, 1000);

                activeTimers.set(roomId, interval);
            } catch (err) {
                console.error('[gameSocket] movie-selected error:', err.message);
            }
        });

        /**
         * 'movie-guess-submitted'
         * Data: { roomId, userId, username, guess }
         */
        socket.on('movie-guess-submitted', async (data) => {
            try {
                const { roomId, userId, username, guess } = data;
                if (!roomId || !userId || !guess) return;

                const state = roundState.get(roomId);
                if (!state) return;

                io.to(roomId).emit('guess-in-chat', {
                    userId,
                    username,
                    guess,
                    timestamp: getCurrentTimestamp(),
                });

                if (state.guessedUsers.has(userId)) return;

                const isCorrect = guess.toLowerCase().trim() === state.word;
                if (!isCorrect) return;

                // --- Correct! ---
                state.guessedUsers.add(userId);

                // Rank-based points: 1st = 100, 2nd = 75, 3rd = 50, rest = 25
                const rankLabels = ['1st', '2nd', '3rd'];
                const rankIndex = state.guessedUsers.size - 1;
                const pointsByRank = [100, 75, 50];
                const points = pointsByRank[rankIndex] !== undefined ? pointsByRank[rankIndex] : 25;
                const pointsRank = rankLabels[rankIndex] || `${rankIndex + 1}th`;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (room) {
                    room.scores[userId] = (room.scores[userId] || 0) + points;
                    await updateData(ROOMS_FILE, roomId, room);
                }

                socket.emit('guess-correct', {
                    points,
                    pointsRank,
                    message: `Correct! (${pointsRank}) +${points} points`,
                    timestamp: getCurrentTimestamp(),
                });

                io.to(roomId).emit('correct-guess', {
                    userId,
                    username,
                    rank: pointsRank,
                    guessedCount: state.guessedUsers.size,
                    timestamp: getCurrentTimestamp(),
                });

                // End round if all guessers got it
                if (room && state.guessedUsers.size >= room.players.length - 1) {
                    clearRoomTimer(roomId);
                    await endRound(io, roomId, 'all-guessed');
                }
            } catch (err) {
                console.error('[gameSocket] movie-guess-submitted error:', err.message);
            }
        });

        // ========================================================
        // ROUND / NEXT-ROUND EVENTS
        // ========================================================

        /**
         * 'next-round'
         * Host advances to the next round.
         * Data: { roomId }
         */
        socket.on('next-round', async (data) => {
            try {
                const { roomId } = data;
                if (!roomId) return;

                const room = await getRecordByKey(ROOMS_FILE, roomId);
                if (!room) return;

                room.currentRound += 1;

                // Check if the game is over
                if (room.currentRound > room.settings.rounds) {
                    await endGame(io, roomId);
                    return;
                }

                // Pick next drawer/actor (round-robin, skip previous)
                const currentRole = room.gameType === 'scribble' ? room.currentDrawer : room.currentActor;
                const currentIdx = room.players.indexOf(currentRole);
                const nextIdx = (currentIdx + 1) % room.players.length;
                const nextPlayer = room.players[nextIdx];

                if (room.gameType === 'scribble') {
                    room.currentDrawer = nextPlayer;
                } else {
                    room.currentActor = nextPlayer;
                }

                room.updatedAt = getCurrentTimestamp();
                await updateData(ROOMS_FILE, roomId, room);

                // Reset round state
                roundState.delete(roomId);

                const roleEvent = room.gameType === 'scribble' ? 'drawer-selected' : 'actor-selected';
                io.to(roomId).emit(roleEvent, {
                    selectedPlayer: nextPlayer,
                    currentRound: room.currentRound,
                    totalRounds: room.settings.rounds,
                    timestamp: getCurrentTimestamp(),
                });

                // Clear canvas for scribble
                if (room.gameType === 'scribble') {
                    io.to(roomId).emit('canvas-clear', { timestamp: getCurrentTimestamp() });
                }

                // Prompt the new player to pick a word / movie
                const selectedSid = socketIdForUser(nextPlayer);
                if (selectedSid) {
                    const selEvent = room.gameType === 'scribble' ? 'word-selection' : 'movie-selection';
                    io.to(selectedSid).emit(selEvent, {
                        message: room.gameType === 'scribble' ? 'Choose a word to draw!' : 'Choose a movie to act!',
                        timestamp: getCurrentTimestamp(),
                    });
                }
            } catch (err) {
                console.error('[gameSocket] next-round error:', err.message);
            }
        });

        // ========================================================
        // NOTIFICATION helper (can be called from any handler)
        // ========================================================

        /**
         * 'notification'
         * Data: { roomId, type, message, duration }
         */
        socket.on('notification', (data) => {
            try {
                const { roomId, type = 'info', message, duration = 3000 } = data;
                const target = roomId ? io.to(roomId) : io;
                target.emit('notification', { type, message, duration, timestamp: getCurrentTimestamp() });
            } catch (err) {
                console.error('[gameSocket] notification error:', err.message);
            }
        });
    }); // end io.on('connection')

    // ════════════════════════════════════════════════════════════
    // Server-side helpers (not inside per-socket scope)
    // ════════════════════════════════════════════════════════════

    /**
     * End the current round — broadcast results and reveal the answer.
     * @param {Server} io
     * @param {string} roomId
     * @param {string} reason - 'time-up' | 'all-guessed'
     */
    async function endRound(io, roomId, reason) {
        try {
            const room = await getRecordByKey(ROOMS_FILE, roomId);
            const state = roundState.get(roomId);
            if (!room) return;

            const answer = state ? state.word : 'unknown';
            roundState.delete(roomId);

            console.log(`⏹️  Round ${room.currentRound} ended in room ${roomId} — ${reason}`);

            io.to(roomId).emit('round-ended', {
                reason,
                answer,
                currentRound: room.currentRound,
                totalRounds: room.settings.rounds,
                scores: room.scores,
                isLastRound: room.currentRound >= room.settings.rounds,
                timestamp: getCurrentTimestamp(),
            });

            // If it was the last round, automatically end the game
            if (room.currentRound >= room.settings.rounds) {
                await endGame(io, roomId);
            }
        } catch (err) {
            console.error('[gameSocket] endRound error:', err.message);
        }
    }

    /**
     * End the entire game — archive results, update stats & leaderboard.
     * @param {Server} io
     * @param {string} roomId
     */
    async function endGame(io, roomId) {
        try {
            const room = await getRecordByKey(ROOMS_FILE, roomId);
            if (!room) return;

            clearRoomTimer(roomId);
            roundState.delete(roomId);

            room.status = 'completed';
            room.updatedAt = getCurrentTimestamp();

            // Determine winner (highest score)
            const sortedPlayers = Object.entries(room.scores)
                .sort(([, a], [, b]) => b - a)
                .map(([userId, points], idx) => ({ rank: idx + 1, userId, points }));

            const winner = sortedPlayers[0] || null;

            // Archive the game
            const gameId = generateId('game');
            const gameRecord = {
                gameId,
                roomId,
                gameType: room.gameType,
                players: room.players,
                scores: room.scores,
                winner: winner ? winner.userId : null,
                rounds: room.settings.rounds,
                completedAt: getCurrentTimestamp(),
            };
            await updateData(GAMES_FILE, gameId, gameRecord);

            // Update each player's persistent stats
            for (const { userId, points } of sortedPlayers) {
                const isWinner = winner && userId === winner.userId;
                await updateUserStats(userId, room.gameType, points, isWinner).catch((e) =>
                    console.error(`[gameSocket] stat update failed for ${userId}:`, e.message)
                );
            }

            await updateData(ROOMS_FILE, roomId, room);

            console.log(`🏁 Game ended in room ${roomId} — winner: ${winner ? winner.userId : 'none'}`);

            io.to(roomId).emit('game-ended', {
                finalResults: sortedPlayers,
                winner,
                gameId,
                gameType: room.gameType,
                timestamp: getCurrentTimestamp(),
            });
        } catch (err) {
            console.error('[gameSocket] endGame error:', err.message);
        }
    }
};
