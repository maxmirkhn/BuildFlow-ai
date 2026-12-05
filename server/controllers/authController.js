const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { DAILY_LIMIT } = require('../middleware/aiLimit');

const COOKIE_NAME = 'token';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isProduction = process.env.NODE_ENV === 'production';

const cookieOptions = () => ({
  httpOnly: true, // JavaScript in the browser can't read it (protects from XSS)
  secure: isProduction, // HTTPS only in production
  sameSite: 'lax',
  maxAge: SEVEN_DAYS,
});

// Create a JWT that says "this is user <id>" and put it in a cookie
function sendLoginCookie(res, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

// POST /api/auth/register   body: { name, email, password }
async function register(req, res) {
  const { name, email, password } = req.body || {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!normalizedName || !normalizedEmail || typeof password !== 'string') {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (normalizedName.length > 60) {
    return res.status(400).json({ error: 'Name must be 60 characters or fewer' });
  }
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  let user;
  try {
    user = await User.create({ name: normalizedName, email: normalizedEmail, password }); // hashed in User.js
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    throw error;
  }
  sendLoginCookie(res, user);
  res.status(201).json({ user: user.toPublic() });
}

// POST /api/auth/login   body: { email, password }
async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  // Same message for "no user" and "wrong password" — don't tell attackers
  // which emails are registered.
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  sendLoginCookie(res, user);
  res.json({ user: user.toPublic() });
}

// POST /api/auth/logout
function logout(req, res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(COOKIE_NAME, options);
  res.json({ message: 'Logged out' });
}

// GET /api/auth/me   (protected — req.user comes from the auth middleware)
// Also returns today's AI credits so the dashboard can show "3 / 5 left".
function me(req, res) {
  const today = new Date().toISOString().slice(0, 10); // same format as middleware/aiLimit.js
  const usage = req.user.aiUsage;
  const used = usage?.date === today ? usage.count : 0; // a new day = nothing used yet

  res.json({
    user: req.user.toPublic(),
    credits: { used, limit: DAILY_LIMIT },
  });
}

module.exports = { register, login, logout, me, COOKIE_NAME };
