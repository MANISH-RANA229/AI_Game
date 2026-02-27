// ============================================================
// server.js — Main entry point for the Gaming Backend
// Express + Socket.io server for Scribble & Dumb Charades
// ============================================================

// Load environment variables from .env file (must be first)
require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const { initializeFiles } = require('./utils/fileStorage');

// ──────────────────────────────────────────────────────────────
// 1. Initialize Express App & HTTP Server
// ──────────────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);

// Read port from environment or default to 5000
const PORT = process.env.PORT || 5000;

// ──────────────────────────────────────────────────────────────
// 2. CORS Configuration
// ──────────────────────────────────────────────────────────────
const corsOptions = {
    origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000'],
    credentials: true,
};

app.use(cors(corsOptions));

// ──────────────────────────────────────────────────────────────
// 3. Built-in Middleware
// ──────────────────────────────────────────────────────────────

// Parse incoming JSON payloads
app.use(express.json());

// Parse URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// Serve static files from the "public" folder (if present)
app.use(express.static(path.join(__dirname, 'public')));

// ──────────────────────────────────────────────────────────────
// 4. Request Logging Middleware
// ──────────────────────────────────────────────────────────────
app.use((req, _res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    next();
});

// ──────────────────────────────────────────────────────────────
// 5. API Routes
// ──────────────────────────────────────────────────────────────

// Health-check endpoint — useful for uptime monitors & load balancers
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date(),
    });
});

// Simple ping/pong endpoint
app.get('/api/ping', (_req, res) => {
    res.json({ message: 'pong' });
});

// Room management routes
const roomRoutes = require('./routes/roomRoutes');
app.use('/api/rooms', roomRoutes);

// User & leaderboard routes
const userRoutes = require('./routes/userRoutes');
app.use('/api', userRoutes);

// Authentication routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// ──────────────────────────────────────────────────────────────
// 6. Socket.io Setup
// ──────────────────────────────────────────────────────────────
const io = new Server(server, {
    cors: corsOptions,
});

// Delegate all socket events to the gameSocket module
require('./sockets/gameSocket')(io);

// ──────────────────────────────────────────────────────────────
// 7. Error Handling Middleware (must be registered last)
// ──────────────────────────────────────────────────────────────
// 404 handler — catches requests that didn't match any route
app.use((_req, res, _next) => {
    res.status(404).json({
        error: 'Not Found',
        message: 'The requested resource does not exist.',
    });
});

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
    console.error(`[ERROR] ${err.stack || err.message}`);

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        error: statusCode === 500 ? 'Internal Server Error' : err.message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
});

// ──────────────────────────────────────────────────────────────
// 8. Start Server
// ──────────────────────────────────────────────────────────────
server.listen(PORT, async () => {
    // Ensure all JSON data files exist in /data
    await initializeFiles();
    console.log(`Server running on http://localhost:${PORT}`);
});
