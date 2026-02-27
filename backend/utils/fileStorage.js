// ============================================================
// fileStorage.js — File-based JSON data storage utility
// Handles all CRUD operations for: rooms, users, games, leaderboard
// ============================================================
//
// Data structures (reference):
//   rooms.json:       { "roomId":  { ...roomData },  ... }
//   users.json:       { "userId":  { ...userData },  ... }
//   games.json:       { "gameId":  { ...gameData },  ... }
//   leaderboard.json: { "all_time": [...], "scribble": [...], "charades": [...] }
//
// Usage examples:
//   const storage = require('./utils/fileStorage');
//
//   await storage.initializeFiles();
//   const rooms  = await storage.getAllRecords('rooms');
//   const room   = await storage.getRecordByKey('rooms', 'room_abc123');
//   await storage.writeData('rooms', { room_abc123: { name: 'Fun Room' } });
//   await storage.updateData('rooms', 'room_abc123', { name: 'Renamed' });
//   await storage.deleteData('rooms', 'room_abc123');
// ============================================================

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const crypto = require('crypto');

// ──────────────────────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────────────────────

/** Absolute path to the /data directory */
const DATA_DIR = path.join(__dirname, '..', 'data');

/** Files that must exist at startup */
const REQUIRED_FILES = ['rooms', 'users', 'games', 'leaderboard'];

// ──────────────────────────────────────────────────────────────
// Internal helpers
// ──────────────────────────────────────────────────────────────

/**
 * Normalise a filename — strips a trailing `.json` if the caller
 * happened to include it, then builds the full path.
 * @param {string} filename - e.g. "rooms" or "rooms.json"
 * @returns {string} Absolute path like ".../data/rooms.json"
 */
const resolveFilePath = (filename) => {
    const base = filename.replace(/\.json$/i, '');
    return path.join(DATA_DIR, `${base}.json`);
};

// ──────────────────────────────────────────────────────────────
// 1. initializeFiles()
// ──────────────────────────────────────────────────────────────

/**
 * Ensure the /data directory and all required JSON files exist.
 * Creates any missing file with an empty object `{}`.
 * Call once at server startup.
 */
const initializeFiles = async () => {
    try {
        // Create /data directory if it doesn't exist
        await fs.mkdir(DATA_DIR, { recursive: true });

        for (const name of REQUIRED_FILES) {
            const filePath = resolveFilePath(name);

            if (!fsSync.existsSync(filePath)) {
                await fs.writeFile(filePath, JSON.stringify({}, null, 2), 'utf-8');
                console.log(`[fileStorage] Created ${name}.json`);
            }
        }

        console.log('[fileStorage] All data files initialised.');
    } catch (err) {
        console.error('[fileStorage] initializeFiles error:', err.message);
    }
};

// ──────────────────────────────────────────────────────────────
// 2. readData(filename)
// ──────────────────────────────────────────────────────────────

/**
 * Read and parse a JSON data file.
 * @param {string} filename - File name without extension (e.g. "rooms")
 * @returns {Object} Parsed data or `{}` on error
 */
const readData = async (filename) => {
    try {
        const filePath = resolveFilePath(filename);
        const raw = await fs.readFile(filePath, 'utf-8');
        return JSON.parse(raw);
    } catch (err) {
        console.error(`[fileStorage] readData("${filename}") error:`, err.message);
        return {};
    }
};

// ──────────────────────────────────────────────────────────────
// 3. writeData(filename, data)
// ──────────────────────────────────────────────────────────────

/**
 * Overwrite a JSON data file with the provided object.
 * @param {string} filename - File name without extension
 * @param {Object} data     - The full object to persist
 * @returns {{ success: boolean, error?: string }}
 */
const writeData = async (filename, data) => {
    try {
        const filePath = resolveFilePath(filename);
        await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
        return { success: true };
    } catch (err) {
        console.error(`[fileStorage] writeData("${filename}") error:`, err.message);
        return { success: false, error: err.message };
    }
};

// ──────────────────────────────────────────────────────────────
// 4. updateData(filename, key, updatedValue)
// ──────────────────────────────────────────────────────────────

/**
 * Merge `updatedValue` into the record identified by `key`.
 * If the key doesn't exist yet it will be created.
 * @param {string} filename     - File name without extension
 * @param {string} key          - Record key / ID
 * @param {Object} updatedValue - Fields to merge into the record
 * @returns {{ success: boolean, data?: Object, error?: string }}
 */
const updateData = async (filename, key, updatedValue) => {
    try {
        const allData = await readData(filename);

        // Merge new values into existing record (or create it)
        allData[key] = {
            ...(allData[key] || {}),
            ...updatedValue,
        };

        const writeResult = await writeData(filename, allData);
        if (!writeResult.success) {
            return { success: false, error: writeResult.error };
        }

        return { success: true, data: allData[key] };
    } catch (err) {
        console.error(`[fileStorage] updateData("${filename}", "${key}") error:`, err.message);
        return { success: false, error: err.message };
    }
};

// ──────────────────────────────────────────────────────────────
// 5. deleteData(filename, key)
// ──────────────────────────────────────────────────────────────

/**
 * Remove a record by its key.
 * @param {string} filename - File name without extension
 * @param {string} key      - Record key / ID to delete
 * @returns {{ success: boolean, error?: string }}
 */
const deleteData = async (filename, key) => {
    try {
        const allData = await readData(filename);

        if (!(key in allData)) {
            return { success: false, error: `Key "${key}" not found in ${filename}` };
        }

        delete allData[key];
        const writeResult = await writeData(filename, allData);
        if (!writeResult.success) {
            return { success: false, error: writeResult.error };
        }

        return { success: true };
    } catch (err) {
        console.error(`[fileStorage] deleteData("${filename}", "${key}") error:`, err.message);
        return { success: false, error: err.message };
    }
};

// ──────────────────────────────────────────────────────────────
// 6. getRecordByKey(filename, key)
// ──────────────────────────────────────────────────────────────

/**
 * Retrieve a single record by its key.
 * @param {string} filename - File name without extension
 * @param {string} key      - Record key / ID
 * @returns {Object|null} The record, or `null` if not found
 */
const getRecordByKey = async (filename, key) => {
    try {
        const allData = await readData(filename);
        return allData[key] ?? null;
    } catch (err) {
        console.error(`[fileStorage] getRecordByKey("${filename}", "${key}") error:`, err.message);
        return null;
    }
};

// ──────────────────────────────────────────────────────────────
// 7. getAllRecords(filename)
// ──────────────────────────────────────────────────────────────

/**
 * Return the entire contents of a data file.
 * @param {string} filename - File name without extension
 * @returns {Object} All records (or `{}` on error)
 */
const getAllRecords = async (filename) => {
    return readData(filename);
};

// ──────────────────────────────────────────────────────────────
// 8. fileExists(filename)
// ──────────────────────────────────────────────────────────────

/**
 * Check whether a data file exists in /data.
 * @param {string} filename - File name without extension
 * @returns {boolean}
 */
const fileExists = (filename) => {
    try {
        const filePath = resolveFilePath(filename);
        return fsSync.existsSync(filePath);
    } catch (err) {
        console.error(`[fileStorage] fileExists("${filename}") error:`, err.message);
        return false;
    }
};

// ──────────────────────────────────────────────────────────────
// 9. Additional Utilities
// ──────────────────────────────────────────────────────────────

/**
 * Generate a unique ID with an optional prefix.
 * Example output: "room_a1b2c3d4e5f6"
 * @param {string} [prefix='id'] - Prefix string (e.g. "room", "user", "game")
 * @returns {string} Unique identifier
 */
const generateId = (prefix = 'id') => {
    const hex = crypto.randomBytes(6).toString('hex'); // 12 hex chars
    return `${prefix}_${hex}`;
};

/**
 * Return the current UTC timestamp in ISO 8601 format.
 * @returns {string} e.g. "2026-02-27T17:20:19.000Z"
 */
const getCurrentTimestamp = () => {
    return new Date().toISOString();
};

/**
 * Return the size of a data file in bytes.
 * @param {string} filename - File name without extension
 * @returns {number} Size in bytes, or 0 if the file doesn't exist
 */
const fileSize = (filename) => {
    try {
        const filePath = resolveFilePath(filename);
        const stats = fsSync.statSync(filePath);
        return stats.size;
    } catch (err) {
        console.error(`[fileStorage] fileSize("${filename}") error:`, err.message);
        return 0;
    }
};

// ──────────────────────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────────────────────

module.exports = {
    initializeFiles,
    readData,
    writeData,
    updateData,
    deleteData,
    getRecordByKey,
    getAllRecords,
    fileExists,
    generateId,
    getCurrentTimestamp,
    fileSize,
};
