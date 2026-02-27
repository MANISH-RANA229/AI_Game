const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getRecordByKey, updateData, getFileContents } = require('../utils/fileStorage');
const { createOrGetUser } = require('./userController');

const USERS_FILE = 'users';

const generateToken = (user) => {
    const payload = {
        userId: user.userId,
        username: user.username,
        email: user.email
    };
    return jwt.sign(payload, process.env.JWT_SECRET || 'fallback_secret_key_123', { expiresIn: '7d' });
};

// 1. Register a new user
const registerUser = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        // Check if user already exists
        const users = await getFileContents(USERS_FILE);
        const existingUser = Object.values(users).find(u => u.email === email || u.username === username);

        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists with that email or username' });
        }

        // Create base user via userController
        const result = await createOrGetUser(username, email);
        if (!result.success) {
            return res.status(500).json({ success: false, message: 'Failed to create user' });
        }

        const newUser = result.user;

        // Hash password & store
        const salt = await bcrypt.genSalt(10);
        newUser.password = await bcrypt.hash(password, salt);

        await updateData(USERS_FILE, newUser.userId, newUser);

        const token = generateToken(newUser);

        // Don't send password back
        const { password: pw, ...userWithoutPassword } = newUser;

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, message: 'Server error during registration' });
    }
};

// 2. Login User
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }

        const users = await getFileContents(USERS_FILE);
        const user = Object.values(users).find(u => u.email === email);

        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        if (!user.password) {
            return res.status(401).json({ success: false, message: 'Invalid account type (maybe guest?)' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const token = generateToken(user);

        const { password: pw, ...userWithoutPassword } = user;

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error during login' });
    }
};

// 3. Guest Login
const guestLogin = async (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({ success: false, message: 'Username is required for guest login' });
        }

        const guestEmail = `guest_${Date.now()}@guest.com`;
        const result = await createOrGetUser(username, guestEmail);

        if (!result.success) {
            return res.status(500).json({ success: false, message: 'Failed to create guest user' });
        }

        const token = generateToken(result.user);

        res.json({
            success: true,
            message: 'Guest login successful',
            token,
            user: result.user
        });

    } catch (error) {
        console.error('Guest login error:', error);
        res.status(500).json({ success: false, message: 'Server error during guest login' });
    }
};

// 4. Verify Token / Get Current User
const getMe = async (req, res) => {
    try {
        const user = await getRecordByKey(USERS_FILE, req.user.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const { password: pw, ...userWithoutPassword } = user;

        res.json({
            success: true,
            user: userWithoutPassword
        });
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = {
    registerUser,
    loginUser,
    guestLogin,
    getMe
};
