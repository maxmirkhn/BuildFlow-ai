const jwt = require('jsonwebtoken');
const User = require('../models/User');

// "protect" runs BEFORE a route handler.
// It reads the login cookie, checks the JWT, loads the user, and puts it in
// req.user. If anything is wrong -> 401 and the route never runs.
async function protect(req, res, next) {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET); // throws if fake/expired
    const user = await User.findById(id);
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }
    req.user = user;
    next(); // all good -> go to the route handler
  } catch {
    return res.status(401).json({ error: 'Session expired, please log in again' });
  }
}

module.exports = { protect };
