const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');

// Frontend origins allowed by CORS, from CLIENT_URL (comma-separated)
const allowedClientOrigins = new Set(
  (process.env.CLIENT_URL || 'http://localhost:5180')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

// Stop early with a clear message if an important setting is missing
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in server/.env (see .env.example)');
  process.exit(1);
}

const app = express();

// ---------- Middleware (runs on every request, in this order) ----------
// Security headers (HSTS, nosniff, frame protection, CSP...) and hides "X-Powered-By: Express"
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || allowedClientOrigins.has(origin));
    },
    credentials: true, // allow the login cookie
  }),
);
app.use(express.json({ limit: '2mb' })); // read JSON bodies (project files can be big)
app.use(cookieParser()); // fills req.cookies

// ---------- Routes ----------
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'BuildFlow AI server is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);

// Unknown /api route -> JSON 404 (not an HTML page)
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ---------- Error handler ----------
// Express 5 sends errors thrown in async handlers here automatically.
// It must have 4 parameters so Express knows it is an error handler.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request is too large' });
  }
  // A badly formed id like /api/projects/abc -> treat as "not found"
  if (err.name === 'CastError') {
    return res.status(404).json({ error: 'Not found' });
  }
  // Errors marked "expose" (like AiError) have a message safe for users
  if (err.expose && err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err); // a real bug -> log it so we can fix it
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// ---------- Start ----------
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  });
