// ============================================================
// userController.js — User profile, stats & leaderboard logic
// ============================================================

const {
    readData,
    updateData,
    getRecordByKey,
    getAllRecords,
    writeData,
    generateId,
    getCurrentTimestamp,
} = require('../utils/fileStorage');

const USERS_FILE = 'users';
const LB_FILE = 'leaderboard';

// ──────────────────────────────────────────────────────────────
// Helper: build a blank stats block
// ──────────────────────────────────────────────────────────────
const emptyStats = () => ({
    scribbleGames: 0,
    scribbleWins: 0,
    scribblePoints: 0,
    charadesGames: 0,
    charadesWins: 0,
    charadesPoints: 0,
});

// ──────────────────────────────────────────────────────────────
// Helper: current YYYY_MM key for monthly leaderboard buckets
// ──────────────────────────────────────────────────────────────
const monthlyKey = () => {
    const d = new Date();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `monthly_${d.getUTCFullYear()}_${mm}`;
};

// ──────────────────────────────────────────────────────────────
// 1. createOrGetUser
// ──────────────────────────────────────────────────────────────

/**
 * Return an existing user by email, or create a brand-new one.
 * @param {string} username
 * @param {string} email
 * @returns {{ success: boolean, user?: Object, isNew?: boolean, error?: string }}
 */
const createOrGetUser = async (username, email) => {
    try {
        if (!username || typeof username !== 'string' || username.trim().length === 0) {
            return { success: false, error: 'Username is required.' };
        }
        if (!email || typeof email !== 'string' || email.trim().length === 0) {
            return { success: false, error: 'Email is required.' };
        }

        // Check if a user with this email already exists
        const allUsers = await getAllRecords(USERS_FILE);
        const existing = Object.values(allUsers).find(
            (u) => u.email.toLowerCase() === email.trim().toLowerCase()
        );

        if (existing) {
            return { success: true, user: existing, isNew: false };
        }

        // Create new user
        const now = getCurrentTimestamp();
        const userId = generateId('user');

        const user = {
            userId,
            username: username.trim(),
            email: email.trim().toLowerCase(),
            totalGamesPlayed: 0,
            totalPoints: 0,
            averageScore: 0,
            createdAt: now,
            stats: emptyStats(),
        };

        const result = await updateData(USERS_FILE, userId, user);
        if (!result.success) {
            return { success: false, error: 'Failed to save user.' };
        }

        return { success: true, user, isNew: true };
    } catch (err) {
        console.error('[userController] createOrGetUser error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 2. getUserById
// ──────────────────────────────────────────────────────────────

/**
 * Fetch a single user by their ID.
 * @param {string} userId
 * @returns {{ success: boolean, user?: Object, error?: string }}
 */
const getUserById = async (userId) => {
    try {
        if (!userId) {
            return { success: false, error: 'userId is required.' };
        }

        const user = await getRecordByKey(USERS_FILE, userId);
        if (!user) {
            return { success: false, error: 'User not found.' };
        }

        return { success: true, user };
    } catch (err) {
        console.error('[userController] getUserById error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 3. updateUserStats
// ──────────────────────────────────────────────────────────────

/**
 * Increment a user's stats after a game ends, then refresh the leaderboard.
 * @param {string} userId
 * @param {string} gameType  - 'scribble' | 'charades'
 * @param {number} points    - Points earned this game
 * @param {boolean} gameWon  - Did the user win?
 * @returns {{ success: boolean, user?: Object, error?: string }}
 */
const updateUserStats = async (userId, gameType, points, gameWon) => {
    try {
        if (!userId) return { success: false, error: 'userId is required.' };
        if (!['scribble', 'charades'].includes(gameType)) {
            return { success: false, error: 'gameType must be "scribble" or "charades".' };
        }
        if (typeof points !== 'number' || points < 0) {
            return { success: false, error: 'points must be a non-negative number.' };
        }

        const user = await getRecordByKey(USERS_FILE, userId);
        if (!user) return { success: false, error: 'User not found.' };

        // Global counters
        user.totalGamesPlayed += 1;
        user.totalPoints += points;
        user.averageScore = Math.round(user.totalPoints / user.totalGamesPlayed);

        // Per-game counters
        user.stats[`${gameType}Games`] += 1;
        user.stats[`${gameType}Points`] += points;
        if (gameWon) {
            user.stats[`${gameType}Wins`] += 1;
        }

        const result = await updateData(USERS_FILE, userId, user);
        if (!result.success) {
            return { success: false, error: 'Failed to update user stats.' };
        }

        // Refresh leaderboard in the background (fire-and-forget)
        updateLeaderboard().catch((e) =>
            console.error('[userController] leaderboard refresh failed:', e.message)
        );

        return { success: true, user };
    } catch (err) {
        console.error('[userController] updateUserStats error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 4. getLeaderboard
// ──────────────────────────────────────────────────────────────

/**
 * Retrieve a leaderboard ranking.
 * @param {string} [gameType='all']        - 'all' | 'scribble' | 'charades'
 * @param {string} [timeframe='all_time']  - 'all_time' | 'monthly' | 'weekly'
 * @param {number} [limit=10]
 * @returns {{ success: boolean, leaderboard: Object[] }}
 */
const getLeaderboard = async (gameType = 'all', timeframe = 'all_time', limit = 10) => {
    try {
        const lb = await getAllRecords(LB_FILE);

        let key;
        if (timeframe === 'monthly') {
            key = monthlyKey();
        } else if (gameType === 'scribble') {
            key = 'scribble';
        } else if (gameType === 'charades') {
            key = 'charades';
        } else {
            key = 'all_time';
        }

        const entries = lb[key] || [];

        // Already sorted during updateLeaderboard, but cap the result count
        return { success: true, leaderboard: entries.slice(0, Number(limit)) };
    } catch (err) {
        console.error('[userController] getLeaderboard error:', err.message);
        return { success: true, leaderboard: [] };
    }
};

// ──────────────────────────────────────────────────────────────
// 5. updateLeaderboard
// ──────────────────────────────────────────────────────────────

/**
 * Rebuild every leaderboard category from the current users.json data.
 * Called automatically after updateUserStats.
 * @returns {{ success: boolean, error?: string }}
 */
const updateLeaderboard = async () => {
    try {
        const allUsers = await getAllRecords(USERS_FILE);
        const users = Object.values(allUsers);

        // --- Helper: build a ranked list from a scoring function ---
        const buildBoard = (scoreFn) =>
            users
                .map((u) => ({
                    userId: u.userId,
                    username: u.username,
                    totalPoints: scoreFn(u),
                    gamesPlayed:
                        scoreFn === allTimeScore
                            ? u.totalGamesPlayed
                            : scoreFn === scribbleScore
                                ? u.stats.scribbleGames
                                : u.stats.charadesGames,
                    avgScore:
                        scoreFn === allTimeScore
                            ? u.averageScore
                            : scoreFn === scribbleScore
                                ? u.stats.scribbleGames > 0
                                    ? Math.round(u.stats.scribblePoints / u.stats.scribbleGames)
                                    : 0
                                : u.stats.charadesGames > 0
                                    ? Math.round(u.stats.charadesPoints / u.stats.charadesGames)
                                    : 0,
                }))
                .filter((e) => e.gamesPlayed > 0)
                .sort((a, b) => b.totalPoints - a.totalPoints)
                .map((e, i) => ({ rank: i + 1, ...e }));

        const allTimeScore = (u) => u.totalPoints;
        const scribbleScore = (u) => u.stats.scribblePoints;
        const charadesScore = (u) => u.stats.charadesPoints;

        const lb = {
            all_time: buildBoard(allTimeScore),
            scribble: buildBoard(scribbleScore),
            charades: buildBoard(charadesScore),
            [monthlyKey()]: buildBoard(allTimeScore), // simplified monthly = current snapshot
        };

        const result = await writeData(LB_FILE, lb);
        return result;
    } catch (err) {
        console.error('[userController] updateLeaderboard error:', err.message);
        return { success: false, error: err.message };
    }
};

// ──────────────────────────────────────────────────────────────
// 6. getUserRank (bonus helper for the rank endpoint)
// ──────────────────────────────────────────────────────────────

/**
 * Find a user's rank inside a specific leaderboard category.
 * @param {string} userId
 * @param {string} [gameType='all']
 * @returns {{ success: boolean, rank?: number, totalPlayers?: number, error?: string }}
 */
const getUserRank = async (userId, gameType = 'all') => {
    try {
        if (!userId) return { success: false, error: 'userId is required.' };

        const lb = await getAllRecords(LB_FILE);

        let key;
        if (gameType === 'scribble') key = 'scribble';
        else if (gameType === 'charades') key = 'charades';
        else key = 'all_time';

        const entries = lb[key] || [];
        const entry = entries.find((e) => e.userId === userId);

        if (!entry) {
            return { success: true, rank: null, totalPlayers: entries.length };
        }

        return { success: true, rank: entry.rank, totalPlayers: entries.length };
    } catch (err) {
        console.error('[userController] getUserRank error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────────────────────

module.exports = {
    createOrGetUser,
    getUserById,
    updateUserStats,
    getLeaderboard,
    updateLeaderboard,
    getUserRank,
};
