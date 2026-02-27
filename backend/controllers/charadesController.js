const { getRecordByKey, updateData, generateId, getCurrentTimestamp } = require('../utils/fileStorage');
const { updateUserStats } = require('./userController');

const ROOMS_FILE = 'rooms';
const GAMES_FILE = 'games';

// Hardcoded Movie DB for MVP
const MOVIES = [
    // EASY
    { movie: "Titanic", difficulty: "easy", language: "English" },
    { movie: "Avatar", difficulty: "easy", language: "English" },
    { movie: "Jaws", difficulty: "easy", language: "English" },
    { movie: "Frozen", difficulty: "easy", language: "English" },
    { movie: "Toy Story", difficulty: "easy", language: "English" },
    { movie: "Jurassic Park", difficulty: "easy", language: "English" },
    { movie: "Harry Potter", difficulty: "easy", language: "English" },
    { movie: "The Lion King", difficulty: "easy", language: "English" },
    { movie: "Star Wars", difficulty: "easy", language: "English" },
    { movie: "Finding Nemo", difficulty: "easy", language: "English" },

    // MEDIUM
    { movie: "Inception", difficulty: "medium", language: "English" },
    { movie: "The Avengers", difficulty: "medium", language: "English" },
    { movie: "Interstellar", difficulty: "medium", language: "English" },
    { movie: "Doctor Strange", difficulty: "medium", language: "English" },
    { movie: "Black Panther", difficulty: "medium", language: "English" },
    { movie: "The Matrix", difficulty: "medium", language: "English" },
    { movie: "Forrest Gump", difficulty: "medium", language: "English" },
    { movie: "Gladiator", difficulty: "medium", language: "English" },
    { movie: "Spider Man", difficulty: "medium", language: "English" },
    { movie: "The Terminator", difficulty: "medium", language: "English" },

    // HARD
    { movie: "The Dark Knight Rises", difficulty: "hard", language: "English" },
    { movie: "Memento", difficulty: "hard", language: "English" },
    { movie: "Mulholland Drive", difficulty: "hard", language: "English" },
    { movie: "Synecdoche, New York", difficulty: "hard", language: "English" },
    { movie: "The Truman Show", difficulty: "hard", language: "English" },
    { movie: "Blade Runner", difficulty: "hard", language: "English" },
    { movie: "No Country for Old Men", difficulty: "hard", language: "English" },
    { movie: "A Clockwork Orange", difficulty: "hard", language: "English" },
    { movie: "The Grand Budapest Hotel", difficulty: "hard", language: "English" },
    { movie: "Eternal Sunshine of the Spotless Mind", difficulty: "hard", language: "English" },

    // BOLLYWOOD (EASY/MEDIUM)
    { movie: "Sholay", difficulty: "easy", language: "Bollywood" },
    { movie: "Dilwale Dulhania Le Jayenge", difficulty: "medium", language: "Bollywood" },
    { movie: "Rang De Basanti", difficulty: "medium", language: "Bollywood" },
    { movie: "3 Idiots", difficulty: "easy", language: "Bollywood" },
    { movie: "Dangal", difficulty: "easy", language: "Bollywood" },
    { movie: "Lagaan", difficulty: "medium", language: "Bollywood" },
    { movie: "Kabhi Khushi Kabhie Gham", difficulty: "medium", language: "Bollywood" },
    { movie: "Swades", difficulty: "medium", language: "Bollywood" },
    { movie: "Chak De India", difficulty: "easy", language: "Bollywood" },
    { movie: "Zindagi Na Milegi Dobara", difficulty: "medium", language: "Bollywood" }
];

/**
 * 8. normalizeMovieName
 * Removes punctuation, extra spaces, making it alphanumeric lowercase.
 */
const normalizeMovieName = (text) => {
    if (!text) return "";
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '') // remove punctuation
        .trim()
        .replace(/\s+/g, ' '); // collapse extra spaces
};

/**
 * 1. initializeCharadesGame
 */
const initializeCharadesGame = async (roomId, gameSettings) => {
    try {
        const room = await getRecordByKey(ROOMS_FILE, roomId);
        if (!room) return { success: false, message: 'Room not found' };

        const players = room.players || [];
        if (players.length < 2) return { success: false, message: 'Not enough players' };

        const currentActor = players[Math.floor(Math.random() * players.length)];
        const roundScores = {};
        players.forEach(p => { roundScores[p] = 0; });

        const gameInstance = {
            gameId: generateId('game_char'),
            roomId,
            gameType: "charades",
            status: "initialized",
            totalRounds: gameSettings.rounds || 3,
            currentRound: 1,
            timerDuration: gameSettings.timerDuration || 90,
            players,
            currentActor,
            roundScores,
            guessOrder: [],
            correctGuessOrder: [],
            roundStartTime: null,
            movieSelected: null,
            movieDifficulty: 'easy',
            isMovieSelected: false,
            createdAt: getCurrentTimestamp()
        };

        await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

        room.activeGameId = gameInstance.gameId;
        room.status = 'playing';
        room.currentRound = 1;
        room.currentActor = currentActor;
        room.scores = {};
        players.forEach(p => { room.scores[p] = 0; });
        room.updatedAt = getCurrentTimestamp();

        await updateData(ROOMS_FILE, roomId, room);

        return { success: true, gameState: gameInstance };
    } catch (error) {
        console.error('initializeCharadesGame error:', error);
        return { success: false, message: 'Internal server error' };
    }
};

/**
 * 2. getMovieOptions
 */
const getMovieOptions = (difficulty = "mixed", language = "any", count = 3) => {
    let pool = MOVIES;

    if (language !== "any") {
        pool = pool.filter(m => m.language === language);
    }

    if (difficulty !== "mixed") {
        const filtered = pool.filter(m => m.difficulty === difficulty);
        if (filtered.length >= count) pool = filtered;
        // fallback to whole filtered pool if strictly missing
    }

    // Shuffle
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, count);
};

/**
 * 3. submitMovieGuess
 */
const submitMovieGuess = async (roomId, userId, guessText, gameInstance) => {
    try {
        if (!gameInstance || !gameInstance.isMovieSelected) {
            return { success: false, isCorrect: false, points: 0, message: 'Round not started' };
        }

        if (gameInstance.correctGuessOrder.includes(userId)) {
            return { success: true, isCorrect: false, points: 0, message: 'You already guessed it!' };
        }

        const normalizedGuess = normalizeMovieName(guessText);
        const correctMovieObj = gameInstance.movieSelected || {};
        const correctMovieName = normalizeMovieName(correctMovieObj.movie);

        if (normalizedGuess === correctMovieName) {
            gameInstance.correctGuessOrder.push(userId);
            const rankIndex = gameInstance.correctGuessOrder.length - 1;

            // Determine points by rank
            const rankPoints = [100, 75, 50]; // 1st, 2nd, 3rd
            let points = rankPoints[rankIndex] !== undefined ? rankPoints[rankIndex] : 25;

            // Bonus for hard difficulty
            if (correctMovieObj.difficulty === 'hard') {
                points += 50;
            }

            // Bonus for speed (guessed in first 60 seconds)
            const elapsedSecs = Math.floor((Date.now() - gameInstance.roundStartTime) / 1000);
            if (elapsedSecs <= 60) {
                points += 20;
            }

            gameInstance.roundScores[userId] = (gameInstance.roundScores[userId] || 0) + points;
            await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

            // Apply to room overall score
            const room = await getRecordByKey(ROOMS_FILE, roomId);
            if (room) {
                room.scores[userId] = (room.scores[userId] || 0) + points;
                await updateData(ROOMS_FILE, roomId, room);
            }

            const totalGuessers = gameInstance.players.length - 1;
            const remainingGuessers = totalGuessers - gameInstance.correctGuessOrder.length;

            const rankLabels = ["1st", "2nd", "3rd"];
            const rankStr = rankLabels[rankIndex] || `${rankIndex + 1}th`;

            return {
                success: true,
                isCorrect: true,
                points,
                rank: rankStr,
                message: `Correct! (+${points} pts)`,
                playerWhoGuessed: userId,
                remainingGuessers
            };
        }

        return { success: true, isCorrect: false, points: 0, message: "Not quite..." };
    } catch (error) {
        console.error('submitMovieGuess error:', error);
        return { success: false, message: 'Internal server error' };
    }
};

/**
 * 4. calculateActorPoints
 * Base 50 + 20 per correct guess + bonus for hard movie.
 */
const calculateActorPoints = async (gameInstance) => {
    if (!gameInstance || !gameInstance.currentActor) return 0;

    const correctGuessCount = gameInstance.correctGuessOrder.length;
    if (correctGuessCount === 0) return 0;

    let points = 50 + (correctGuessCount * 20);

    const diff = gameInstance.movieSelected?.difficulty;
    if (diff === 'hard') points += 30;
    if (diff === 'medium') points += 10;

    gameInstance.roundScores[gameInstance.currentActor] =
        (gameInstance.roundScores[gameInstance.currentActor] || 0) + points;

    const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);
    if (room) {
        room.scores[gameInstance.currentActor] = (room.scores[gameInstance.currentActor] || 0) + points;
        await updateData(ROOMS_FILE, room.roomId, room);
    }

    await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

    return points;
};

/**
 * 6. endCharadesRound
 */
const endCharadesRound = async (gameInstance) => {
    try {
        if (!gameInstance) return { success: false };

        const actorPoints = await calculateActorPoints(gameInstance);
        const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);

        const rankLabels = ["1st", "2nd", "3rd"];
        const correctGuessers = gameInstance.correctGuessOrder.map((uid, idx) => ({
            userId: uid,
            rank: rankLabels[idx] || `${idx + 1}th`,
            points: gameInstance.roundScores[uid] || 0
        }));

        const roundSummary = {
            correctMovie: gameInstance.movieSelected?.movie || "Unknown",
            correctGuessers,
            actorPoints,
            roundScores: gameInstance.roundScores,
            totalGameScores: room ? room.scores : {}
        };

        return { success: true, roundSummary };
    } catch (error) {
        console.error('endCharadesRound error:', error);
        return { success: false };
    }
};

/**
 * 5. selectNextActor
 */
const selectNextActor = async (gameInstance) => {
    if (!gameInstance) return { success: false };

    if (gameInstance.currentRound < gameInstance.totalRounds) {
        gameInstance.currentRound += 1;

        const currentIdx = gameInstance.players.indexOf(gameInstance.currentActor);
        const nextIdx = (currentIdx + 1) % gameInstance.players.length;
        gameInstance.currentActor = gameInstance.players[nextIdx];

        gameInstance.players.forEach(p => { gameInstance.roundScores[p] = 0; });
        gameInstance.correctGuessOrder = [];
        gameInstance.movieSelected = null;
        gameInstance.isMovieSelected = false;
        gameInstance.roundStartTime = null;

        await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

        const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);
        if (room) {
            room.currentRound = gameInstance.currentRound;
            room.currentActor = gameInstance.currentActor;
            room.updatedAt = getCurrentTimestamp();
            await updateData(ROOMS_FILE, room.roomId, room);
        }

        return {
            success: true,
            nextActorId: gameInstance.currentActor,
            gameEnded: false,
            newRound: gameInstance.currentRound
        };
    }

    return { success: true, gameEnded: true, nextActorId: null };
};

/**
 * 7. endCharadesGame
 */
const endCharadesGame = async (gameInstance) => {
    try {
        if (!gameInstance) return { success: false };

        const room = await getRecordByKey(ROOMS_FILE, gameInstance.roomId);
        if (!room) return { success: false };

        const totalScores = room.scores || {};

        const finalLeaderboard = Object.entries(totalScores)
            .sort(([, a], [, b]) => b - a)
            .map(([userId, points], index) => ({ rank: index + 1, userId, points }));

        const winner = finalLeaderboard[0] || null;

        for (const player of finalLeaderboard) {
            const isWinner = winner && player.userId === winner.userId;
            await updateUserStats(player.userId, 'charades', player.points, isWinner).catch(e =>
                console.error(`[charadesController] User stat update failed for ${player.userId}`, e.message)
            );
        }

        gameInstance.status = 'completed';
        gameInstance.completedAt = getCurrentTimestamp();
        await updateData(GAMES_FILE, gameInstance.gameId, gameInstance);

        room.status = 'completed';
        room.activeGameId = null;
        room.updatedAt = getCurrentTimestamp();
        await updateData(ROOMS_FILE, room.roomId, room);

        return { success: true, finalLeaderboard, winner };
    } catch (error) {
        console.error('endCharadesGame error:', error);
        return { success: false };
    }
};

/**
 * 9. getGameState
 */
const getGameState = async (roomId) => {
    const room = await getRecordByKey(ROOMS_FILE, roomId);
    if (!room || !room.activeGameId) return null;
    return await getRecordByKey(GAMES_FILE, room.activeGameId);
};

module.exports = {
    initializeCharadesGame,
    getMovieOptions,
    normalizeMovieName,
    submitMovieGuess,
    calculateActorPoints,
    endCharadesRound,
    selectNextActor,
    endCharadesGame,
    getGameState
};
