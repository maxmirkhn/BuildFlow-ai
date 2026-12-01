const mongoose = require('mongoose');

// Connects to MongoDB once when the server starts.
// If it fails, we stop the server: without a database nothing works.
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing in server/.env');
  }

  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

module.exports = connectDB;
