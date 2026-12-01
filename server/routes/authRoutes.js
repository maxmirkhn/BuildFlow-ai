const express = require('express');
const { register, login, logout, me } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// These paths are added after "/api/auth" (see server.js)
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, me); // protect runs first, then me

module.exports = router;
