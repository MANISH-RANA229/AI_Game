// ============================================================
// userRoutes.js — Express routes for user profiles & leaderboard
// Base paths: /api/users  and  /api/leaderboard
// ============================================================

const express = require('express');
const router = express.Router();
const {
    createOrGetUser,
    getUserById,
    updateUserStats,
    getLeaderboard,
    getUserRank,
} = require('../controllers/userController');

// ──────────────────────────────────────────────────────────────
// POST /api/users — Create or retrieve a user
// Body: { username, email }
// ──────────────────────────────────────────────────────────────
router.post('/users', async (req, res) => {
    try {
        const { username, email } = req.body;
        const result = await createOrGetUser(username, email);
        const status = result.success ? (result.isNew ? 201 : 200) : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[userRoutes] POST /users error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// GET /api/users/:userId — Get user profile + rank
// ──────────────────────────────────────────────────────────────
router.get('/users/:userId', async (req, res) => {
    try {
        const result = await getUserById(req.params.userId);
        if (!result.success) {
            return res.status(404).json(result);
        }

        // Attach overall rank as a convenience
        const rankInfo = await getUserRank(req.params.userId, 'all');
        return res.json({ ...result, rank: rankInfo.rank, totalPlayers: rankInfo.totalPlayers });
    } catch (err) {
        console.error('[userRoutes] GET /users/:userId error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// POST /api/users/:userId/stats — Update stats after a game
// Body: { gameType, points, gameWon }
// ──────────────────────────────────────────────────────────────
router.post('/users/:userId/stats', async (req, res) => {
    try {
        const { gameType, points, gameWon } = req.body;
        const result = await updateUserStats(
            req.params.userId,
            gameType,
            Number(points),
            Boolean(gameWon)
        );
        const status = result.success ? 200 : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[userRoutes] POST /users/:userId/stats error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// GET /api/leaderboard — Get leaderboard rankings
// Query: ?gameType=scribble|charades|all&timeframe=all_time|monthly|weekly&limit=10
// ──────────────────────────────────────────────────────────────
router.get('/leaderboard', async (req, res) => {
    try {
        const { gameType = 'all', timeframe = 'all_time', limit = 10 } = req.query;
        const result = await getLeaderboard(gameType, timeframe, Number(limit));
        return res.json(result);
    } catch (err) {
        console.error('[userRoutes] GET /leaderboard error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// GET /api/leaderboard/:userId/rank — Get a user's rank
// Query: ?gameType=scribble|charades|all
// ──────────────────────────────────────────────────────────────
router.get('/leaderboard/:userId/rank', async (req, res) => {
    try {
        const { gameType = 'all' } = req.query;
        const result = await getUserRank(req.params.userId, gameType);
        const status = result.success ? 200 : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[userRoutes] GET /leaderboard/:userId/rank error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

module.exports = router;
