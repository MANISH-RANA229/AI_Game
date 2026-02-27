const { getRecordByKey, updateData, generateId, getCurrentTimestamp } = require('../utils/fileStorage');
const { updateUserStats } = require('./userController');

const ROOMS_FILE = 'rooms';
const GAMES_FILE = 'games';

// Hardcoded Word DB for MVP
const WORDS = [
    // EASY
    { word: "cat", difficulty: "easy" },
    { word: "dog", difficulty: "easy" },
    { word: "sun", difficulty: "easy" },
    { word: "tree", difficulty: "easy" },
    { word: "fish", difficulty: "easy" },
    { word: "bird", difficulty: "easy" },
    { word: "house", difficulty: "easy" },
    { word: "flower", difficulty: "easy" },
    { word: "door", difficulty: "easy" },
    { word: "star", difficulty: "easy" },
    { word: "apple", difficulty: "easy" },
    { word: "moon", difficulty: "easy" },

    // MEDIUM
    { word: "pizza", difficulty: "medium" },
    { word: "skateboard", difficulty: "medium" },
    { word: "elephant", difficulty: "medium" },
    { word: "helicopter", difficulty: "medium" },
    { word: "volcano", difficulty: "medium" },
    { word: "telescope", difficulty: "medium" },
    { word: "painting", difficulty: "medium" },
    { word: "mountain", difficulty: "medium" },
    { word: "rainbow", difficulty: "medium" },
    { word: "giraffe", difficulty: "medium" },
    { word: "bicycle", difficulty: "medium" },

    // HARD
    { word: "nostalgia", difficulty: "hard" },
    { word: "microscope", difficulty: "hard" },
    { word: "serendipity", difficulty: "hard" },
    { word: "archaeology", difficulty: "hard" },
    { word: "constellation", difficulty: "hard" },
    { word: "chameleon", difficulty: "hard" },
    { word: "symphony", difficulty: "hard" },
    { word: "metamorphosis", difficulty: "hard" },
    { word: "kaleidoscope", difficulty: "hard" },
    { word: "renaissance", difficulty: "hard" }
];

/**
 * 1. initializeScribbleGame
 * Sets up a fresh game instance for a room.
 */
const initializeScribbleGame = async (roomId, gameSettings) => {
    try {
        const room = await getRecordByKey(ROOMS_FILE, roomId);
        if (!room) return { success: false, message: 'Room not found' };

        const players = room.players || [];
        if (players.length < 2) return { success: false, message: 'Not enough players' };

        const currentDrawer = players[Math.floor(Math.random() * players.length)];
        const roundScores = {};
        players.forEach(p => { roundScores[p] = 0; });

        const gameInstance = {
            gameId: generateId('game_scrib'),
            roomId,
            gameType: "scribble",
            status: "initialized",
            totalRounds: gameSettings.rounds || 3,
            currentRound: 1,
            drawingTime: gameSettings.drawingTime || 60,
            players,
            currentDrawer,
            roundScores,
            guessOrder: [],
            roundStartTime: null,
            wordSelected: null,
            isWordSelected: false,
            createdAt: getCurrentTimestamp()
        };

        // Temporarily storing active game state in GAMES_FILE (it will be finalized on game end)
        await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

        // Link game to room
        room.activeGameId = gameInstance.gameId;
        room.status = 'playing';
        room.currentRound = 1;
        room.currentDrawer = currentDrawer;
        room.scores = {};
        players.forEach(p => { room.scores[p] = 0; });
        room.updatedAt = getCurrentTimestamp();

        await updateData(ROOMS_FILE, roomId, room);

        return { success: true, gameState: gameInstance };
    } catch (error) {
        console.error('initializeScribbleGame error:', error);
        return { success: false, message: 'Internal server error' };
    }
};

/**
 * 2. getWordOptions
 * Filters DB and returns 3 random words based on difficulty.
 */
const getWordOptions = (difficulty = "mixed", count = 3) => {
    let pool = WORDS;
    if (difficulty !== "mixed") {
        pool = WORDS.filter(w => w.difficulty === difficulty);
        // Fallback if not enough words in that difficulty
        if (pool.length < count) pool = WORDS;
    }

    // Shuffle array (Fisher-Yates)
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, count);
};

/**
 * 8. normalizeGuess (Helper)
 */
const normalizeGuess = (text) => {
    if (!text) return "";
    return text.toLowerCase().trim().replace(/\s+/g, ' ');
};

/**
 * 9. formatWordBlanks (Helper)
 */
const formatWordBlanks = (word) => {
    if (!word) return "";
    return word.replace(/[a-zA-Z0-9]/g, '_').split('').join(' ');
};

/**
 * 3. submitGuess
 */
const submitGuess = async (roomId, userId, guessText, gameInstance) => {
    try {
        if (!gameInstance || !gameInstance.isWordSelected) {
            return { success: false, isCorrect: false, points: 0, message: 'Round not started' };
        }

        // Already guessed correctly?
        if (gameInstance.guessOrder.includes(userId)) {
            return { success: true, isCorrect: false, points: 0, message: 'You already guessed it!' };
        }

        const normalizedGuess = normalizeGuess(guessText);
        const correctWord = normalizeGuess(gameInstance.wordSelected);

        if (normalizedGuess === correctWord) {
            // Calculate points
            const elapsedSecs = Math.floor((Date.now() - gameInstance.roundStartTime) / 1000);
            const remainingSecs = Math.max(0, gameInstance.drawingTime - elapsedSecs);
            const timePercent = remainingSecs / gameInstance.drawingTime;

            let points = 0;
            if (timePercent >= 0.8) points = 100;
            else if (timePercent >= 0.5) points = 75;
            else if (timePercent > 0.1) points = 50;
            else if (remainingSecs > 0) points = 20;

            // Update Active Game Instance
            gameInstance.roundScores[userId] = (gameInstance.roundScores[userId] || 0) + points;
            gameInstance.guessOrder.push(userId);
            await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

            // Update Room Overall Scores
            const room = await getRecordByKey(ROOMS_FILE, roomId);
            if (room) {
                room.scores[userId] = (room.scores[userId] || 0) + points;
                await updateData(ROOMS_FILE, roomId, room);
            }

            const totalGuessers = gameInstance.players.length - 1; // excluding drawer
            const remainingGuessers = totalGuessers - gameInstance.guessOrder.length;

            return {
                success: true,
                isCorrect: true,
                points,
                message: `Correct! (+${points} pts)`,
                playerWhoGuessed: userId,
                remainingGuessers
            };
        }

        return { success: true, isCorrect: false, points: 0, message: "Not quite..." };
    } catch (error) {
        console.error('submitGuess error:', error);
        return { success: false, message: 'Internal server error' };
    }
};

/**
 * 4. calculateDrawerPoints
 * Base 50 + 20 per correct guess.
 */
const calculateDrawerPoints = async (gameInstance) => {
    if (!gameInstance || !gameInstance.currentDrawer) return 0;

    const correctGuesses = gameInstance.guessOrder.length;
    if (correctGuesses === 0) return 0;

    const points = 50 + (correctGuesses * 20);

    gameInstance.roundScores[gameInstance.currentDrawer] =
        (gameInstance.roundScores[gameInstance.currentDrawer] || 0) + points;

    // Update Room Overall Scores for drawer
    const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);
    if (room) {
        room.scores[gameInstance.currentDrawer] = (room.scores[gameInstance.currentDrawer] || 0) + points;
        await updateData(ROOMS_FILE, room.roomId, room);
    }

    await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

    return points;
};

/**
 * 6. endScribbleRound
 */
const endScribbleRound = async (gameInstance) => {
    try {
        if (!gameInstance) return { success: false };

        // 1. Give drawer points
        const drawerPoints = await calculateDrawerPoints(gameInstance);

        // 2. Fetch fresh room scores
        const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);

        // 3. Compile Summary
        const correctGuessers = gameInstance.guessOrder.map((uid, idx) => ({
            userId: uid,
            order: idx + 1,
            points: gameInstance.roundScores[uid] || 0
        }));

        const roundSummary = {
            correctWord: gameInstance.wordSelected,
            correctGuessers,
            drawerPoints,
            roundScores: gameInstance.roundScores,
            totalGameScores: room ? room.scores : {}
        };

        return { success: true, roundSummary };
    } catch (error) {
        console.error('endScribbleRound error:', error);
        return { success: false };
    }
};

/**
 * 5. selectNextDrawer
 */
const selectNextDrawer = async (gameInstance) => {
    if (!gameInstance) return { success: false };

    if (gameInstance.currentRound < gameInstance.totalRounds) {
        // Advance round
        gameInstance.currentRound += 1;

        // Find next drawer (simple round-robin based on array index)
        const currentIdx = gameInstance.players.indexOf(gameInstance.currentDrawer);
        const nextIdx = (currentIdx + 1) % gameInstance.players.length;
        gameInstance.currentDrawer = gameInstance.players[nextIdx];

        // Reset round state
        gameInstance.players.forEach(p => { gameInstance.roundScores[p] = 0; });
        gameInstance.guessOrder = [];
        gameInstance.wordSelected = null;
        gameInstance.isWordSelected = false;
        gameInstance.roundStartTime = null;

        await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

        // Sync room
        const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);
        if (room) {
            room.currentRound = gameInstance.currentRound;
            room.currentDrawer = gameInstance.currentDrawer;
            room.updatedAt = getCurrentTimestamp();
            await updateData(ROOMS_FILE, room.roomId, room);
        }

        return {
            success: true,
            nextDrawerId: gameInstance.currentDrawer,
            gameEnded: false,
            newRound: gameInstance.currentRound
        };
    }

    return { success: true, gameEnded: true, nextDrawerId: null };
};

/**
 * 7. endScribbleGame
 */
const endScribbleGame = async (gameInstance) => {
    try {
        if (!gameInstance) return { success: false };

        const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);
        if (!room) return { success: false };

        const totalScores = room.scores || {};

        // Sort players by total points DESC
        const finalLeaderboard = Object.entries(totalScores)
            .sort(([, a], [, b]) => b - a)
            .map(([userId, points], index) => ({ rank: index + 1, userId, points }));

        const winner = finalLeaderboard[0] || null;

        // Update global persistent User stats
        for (const player of finalLeaderboard) {
            const isWinner = winner && player.userId === winner.userId;
            await updateUserStats(player.userId, 'scribble', player.points, isWinner).catch(e =>
                console.error(`[scribbleController] User stat update failed for ${player.userId}`, e.message)
            );
        }

        // Mark Game state completed
        gameInstance.status = 'completed';
        gameInstance.completedAt = getCurrentTimestamp();
        await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

        // Update Room state
        room.status = 'completed';
        room.activeGameId = null;
        room.updatedAt = getCurrentTimestamp();
        await updateData(ROOMS_FILE, room.roomId, room);

        return { success: true, finalLeaderboard, winner };
    } catch (error) {
        console.error('endScribbleGame error:', error);
        return { success: false };
    }
};

/**
 * 10. getGameState
 */
const getGameState = async (roomId) => {
    const room = await getRecordByKey(ROOMS_FILE, roomId);
    if (!room || !room.activeGameId) return null;
    return await getRecordByKey(GAMES_FILE, room.activeGameId);
};

module.exports = {
    initializeScribbleGame,
    getWordOptions,
    normalizeGuess,
    formatWordBlanks,
    submitGuess,
    calculateDrawerPoints,
    endScribbleRound,
    selectNextDrawer,
    endScribbleGame,
    getGameState
};
