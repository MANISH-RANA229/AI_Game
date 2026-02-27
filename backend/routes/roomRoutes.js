// ============================================================
// roomRoutes.js — Express routes for room management
// Base path: /api/rooms
// ============================================================

const express = require('express');
const router = express.Router();
const {
    createRoom,
    joinRoom,
    leaveRoom,
    getRoomById,
    getPublicRooms,
    updateRoomSettings,
    getPlayersInRoom,
    deleteRoom,
} = require('../controllers/roomController');

// ──────────────────────────────────────────────────────────────
// POST /api/rooms — Create a new room
// Body: { roomName, gameType, maxPlayers, isPublic, settings, hostId }
// ──────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
    try {
        const result = await createRoom(req.body);
        const status = result.success ? 201 : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[roomRoutes] POST / error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// GET /api/rooms — List public waiting rooms
// Query: ?gameType=scribble|charades|all&limit=10
// ──────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const { gameType = 'all', limit = 10 } = req.query;
        const result = await getPublicRooms(gameType, limit);
        return res.json(result);
    } catch (err) {
        console.error('[roomRoutes] GET / error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// GET /api/rooms/:roomId — Get room details
// ──────────────────────────────────────────────────────────────
router.get('/:roomId', async (req, res) => {
    try {
        const result = await getRoomById(req.params.roomId);

        if (!result.success) {
            return res.status(404).json(result);
        }

        // Attach player info
        const players = await getPlayersInRoom(req.params.roomId);
        return res.json({ ...result, players: players.players, playerCount: players.count });
    } catch (err) {
        console.error('[roomRoutes] GET /:roomId error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// POST /api/rooms/:roomId/join — Join a room
// Body: { userId, username }
// ──────────────────────────────────────────────────────────────
router.post('/:roomId/join', async (req, res) => {
    try {
        const { userId, username } = req.body;
        const result = await joinRoom(req.params.roomId, userId, username);
        const status = result.success ? 200 : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[roomRoutes] POST /:roomId/join error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// POST /api/rooms/:roomId/leave — Leave a room
// Body: { userId }
// ──────────────────────────────────────────────────────────────
router.post('/:roomId/leave', async (req, res) => {
    try {
        const { userId } = req.body;
        const result = await leaveRoom(req.params.roomId, userId);
        const status = result.success ? 200 : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[roomRoutes] POST /:roomId/leave error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// PUT /api/rooms/:roomId/settings — Update room settings (host only)
// Body: { hostId, newSettings }
// ──────────────────────────────────────────────────────────────
router.put('/:roomId/settings', async (req, res) => {
    try {
        const { hostId, newSettings } = req.body;
        const result = await updateRoomSettings(req.params.roomId, hostId, newSettings);
        const status = result.success ? 200 : 400;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[roomRoutes] PUT /:roomId/settings error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// ──────────────────────────────────────────────────────────────
// DELETE /api/rooms/:roomId — Delete a room
// ──────────────────────────────────────────────────────────────
router.delete('/:roomId', async (req, res) => {
    try {
        const result = await deleteRoom(req.params.roomId);
        const status = result.success ? 200 : 404;
        return res.status(status).json(result);
    } catch (err) {
        console.error('[roomRoutes] DELETE /:roomId error:', err.message);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

module.exports = router;
