// ============================================================
// roomController.js — Room management business logic
// Handles creation, joining, leaving, and settings for game rooms
// ============================================================

const {
    readData,
    writeData,
    updateData,
    deleteData,
    getRecordByKey,
    getAllRecords,
    generateId,
    getCurrentTimestamp,
} = require('../utils/fileStorage');

const FILE = 'rooms';

// ──────────────────────────────────────────────────────────────
// Validation helpers
// ──────────────────────────────────────────────────────────────

const VALID_GAME_TYPES = ['scribble', 'charades'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard', 'mixed'];

const DEFAULT_SETTINGS = {
    rounds: 3,
    drawingTime: 60,
    timerDuration: 60,
    difficulty: 'medium',
};

// ──────────────────────────────────────────────────────────────
// 1. createRoom
// ──────────────────────────────────────────────────────────────

/**
 * Create a new game room.
 * @param {Object} roomData - { roomName, gameType, maxPlayers, isPublic, settings, hostId }
 * @returns {{ success: boolean, room?: Object, error?: string }}
 */
const createRoom = async (roomData) => {
    try {
        const { roomName, gameType, maxPlayers = 8, isPublic = true, settings = {}, hostId } = roomData;

        // --- Validation ---
        if (!roomName || typeof roomName !== 'string' || roomName.trim().length === 0) {
            return { success: false, error: 'Room name is required.' };
        }
        if (!hostId) {
            return { success: false, error: 'Host ID is required.' };
        }
        if (!VALID_GAME_TYPES.includes(gameType)) {
            return { success: false, error: `gameType must be one of: ${VALID_GAME_TYPES.join(', ')}` };
        }
        if (maxPlayers < 2 || maxPlayers > 20) {
            return { success: false, error: 'maxPlayers must be between 2 and 20.' };
        }

        // Validate difficulty if provided
        if (settings.difficulty && !VALID_DIFFICULTIES.includes(settings.difficulty)) {
            return { success: false, error: `difficulty must be one of: ${VALID_DIFFICULTIES.join(', ')}` };
        }

        const now = getCurrentTimestamp();
        const roomId = generateId('room');

        const room = {
            roomId,
            roomName: roomName.trim(),
            gameType,
            hostId,
            status: 'waiting',
            players: [hostId],          // Host is the first player
            maxPlayers: Number(maxPlayers),
            isPublic: Boolean(isPublic),
            settings: { ...DEFAULT_SETTINGS, ...settings },
            currentRound: 0,
            currentDrawer: null,
            currentActor: null,
            scores: {},
            createdAt: now,
            updatedAt: now,
        };

        // Persist
        const result = await updateData(FILE, roomId, room);
        if (!result.success) {
            return { success: false, error: 'Failed to save room.' };
        }

        return { success: true, room };
    } catch (err) {
        console.error('[roomController] createRoom error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 2. joinRoom
// ──────────────────────────────────────────────────────────────

/**
 * Add a player to an existing room.
 * @param {string} roomId
 * @param {string} userId
 * @param {string} username
 * @returns {{ success: boolean, room?: Object, players?: string[], message?: string, error?: string }}
 */
const joinRoom = async (roomId, userId, username) => {
    try {
        if (!roomId || !userId) {
            return { success: false, error: 'roomId and userId are required.' };
        }

        const room = await getRecordByKey(FILE, roomId);
        if (!room) {
            return { success: false, error: 'Room not found.' };
        }
        if (room.status !== 'waiting') {
            return { success: false, error: 'Room is not accepting players (status: ' + room.status + ').' };
        }
        if (room.players.length >= room.maxPlayers) {
            return { success: false, error: 'Room is full.' };
        }
        if (room.players.includes(userId)) {
            return { success: false, error: 'You are already in this room.' };
        }

        // Add player
        room.players.push(userId);
        room.updatedAt = getCurrentTimestamp();

        const result = await updateData(FILE, roomId, room);
        if (!result.success) {
            return { success: false, error: 'Failed to update room.' };
        }

        return {
            success: true,
            room,
            players: room.players,
            message: `${username || userId} joined the room.`,
        };
    } catch (err) {
        console.error('[roomController] joinRoom error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 3. leaveRoom
// ──────────────────────────────────────────────────────────────

/**
 * Remove a player from a room. Reassigns host or deletes the room
 * when the last player leaves.
 * @param {string} roomId
 * @param {string} userId
 * @returns {{ success: boolean, message?: string, deleted?: boolean, error?: string }}
 */
const leaveRoom = async (roomId, userId) => {
    try {
        if (!roomId || !userId) {
            return { success: false, error: 'roomId and userId are required.' };
        }

        const room = await getRecordByKey(FILE, roomId);
        if (!room) {
            return { success: false, error: 'Room not found.' };
        }
        if (!room.players.includes(userId)) {
            return { success: false, error: 'User is not in this room.' };
        }

        // Remove the player
        room.players = room.players.filter((id) => id !== userId);

        // Room is now empty — delete it
        if (room.players.length === 0) {
            await deleteData(FILE, roomId);
            return { success: true, message: 'Room deleted (no players remaining).', deleted: true };
        }

        // If the departing user was the host, promote the next player
        if (room.hostId === userId) {
            room.hostId = room.players[0];
        }

        room.updatedAt = getCurrentTimestamp();
        await updateData(FILE, roomId, room);

        return { success: true, message: `User ${userId} left the room.`, deleted: false };
    } catch (err) {
        console.error('[roomController] leaveRoom error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 4. getRoomById
// ──────────────────────────────────────────────────────────────

/**
 * Fetch a single room by its ID.
 * @param {string} roomId
 * @returns {{ success: boolean, room?: Object, error?: string }}
 */
const getRoomById = async (roomId) => {
    try {
        if (!roomId) {
            return { success: false, error: 'roomId is required.' };
        }

        const room = await getRecordByKey(FILE, roomId);
        if (!room) {
            return { success: false, error: 'Room not found.' };
        }

        return { success: true, room };
    } catch (err) {
        console.error('[roomController] getRoomById error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 5. getPublicRooms
// ──────────────────────────────────────────────────────────────

/**
 * List public rooms that are still waiting for players.
 * @param {string} [gameType='all'] - Filter by game type
 * @param {number} [limit=10]       - Max results to return
 * @returns {{ success: boolean, rooms: Object[] }}
 */
const getPublicRooms = async (gameType = 'all', limit = 10) => {
    try {
        const allRooms = await getAllRecords(FILE);

        let rooms = Object.values(allRooms)
            .filter((r) => r.isPublic === true)
            .filter((r) => r.status === 'waiting')
            .filter((r) => r.players.length < r.maxPlayers);

        // Optional gameType filter
        if (gameType && gameType !== 'all') {
            rooms = rooms.filter((r) => r.gameType === gameType);
        }

        // Sort newest first, then cap results
        rooms.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        rooms = rooms.slice(0, Number(limit));

        return { success: true, rooms };
    } catch (err) {
        console.error('[roomController] getPublicRooms error:', err.message);
        return { success: true, rooms: [] };
    }
};

// ──────────────────────────────────────────────────────────────
// 6. updateRoomSettings
// ──────────────────────────────────────────────────────────────

/**
 * Update room settings. Only the host may do this.
 * @param {string} roomId
 * @param {string} hostId   - Must match the room's current host
 * @param {Object} newSettings
 * @returns {{ success: boolean, room?: Object, error?: string }}
 */
const updateRoomSettings = async (roomId, hostId, newSettings) => {
    try {
        if (!roomId || !hostId) {
            return { success: false, error: 'roomId and hostId are required.' };
        }

        const room = await getRecordByKey(FILE, roomId);
        if (!room) {
            return { success: false, error: 'Room not found.' };
        }
        if (room.hostId !== hostId) {
            return { success: false, error: 'Only the host can update room settings.' };
        }

        // Validate difficulty if provided
        if (newSettings.difficulty && !VALID_DIFFICULTIES.includes(newSettings.difficulty)) {
            return { success: false, error: `difficulty must be one of: ${VALID_DIFFICULTIES.join(', ')}` };
        }

        room.settings = { ...room.settings, ...newSettings };
        room.updatedAt = getCurrentTimestamp();

        const result = await updateData(FILE, roomId, room);
        if (!result.success) {
            return { success: false, error: 'Failed to update room settings.' };
        }

        return { success: true, room };
    } catch (err) {
        console.error('[roomController] updateRoomSettings error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 7. getPlayersInRoom
// ──────────────────────────────────────────────────────────────

/**
 * Return the player list and count for a room.
 * @param {string} roomId
 * @returns {{ success: boolean, players?: string[], count?: number, error?: string }}
 */
const getPlayersInRoom = async (roomId) => {
    try {
        if (!roomId) {
            return { success: false, error: 'roomId is required.' };
        }

        const room = await getRecordByKey(FILE, roomId);
        if (!room) {
            return { success: false, error: 'Room not found.' };
        }

        return { success: true, players: room.players, count: room.players.length };
    } catch (err) {
        console.error('[roomController] getPlayersInRoom error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// 8. deleteRoom
// ──────────────────────────────────────────────────────────────

/**
 * Delete a room entirely.
 * @param {string} roomId
 * @returns {{ success: boolean, message?: string, error?: string }}
 */
const deleteRoom = async (roomId) => {
    try {
        if (!roomId) {
            return { success: false, error: 'roomId is required.' };
        }

        const room = await getRecordByKey(FILE, roomId);
        if (!room) {
            return { success: false, error: 'Room not found.' };
        }

        await deleteData(FILE, roomId);
        return { success: true, message: 'Room deleted successfully.' };
    } catch (err) {
        console.error('[roomController] deleteRoom error:', err.message);
        return { success: false, error: 'Internal server error.' };
    }
};

// ──────────────────────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────────────────────

module.exports = {
    createRoom,
    joinRoom,
    leaveRoom,
    getRoomById,
    getPublicRooms,
    updateRoomSettings,
    getPlayersInRoom,
    deleteRoom,
};
