const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// POST /api/auth/register
router.post('/register', authController.registerUser);

// POST /api/auth/login
router.post('/login', authController.loginUser);

// POST /api/auth/guest
router.post('/guest', authController.guestLogin);

// GET /api/auth/me (Protected Route)
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
