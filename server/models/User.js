const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true, // MongoDB index: two users can't share an email
      lowercase: true,
      trim: true,
    },
    // select: false = the password is NOT returned by queries unless we
    // ask for it with .select('+password'). Safer by default.
    password: { type: String, required: true, minlength: 8, select: false },
    // How many AI generations this user did today (see middleware/aiLimit.js)
    aiUsage: {
      date: { type: String, default: '' }, // "YYYY-MM-DD"
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true }, // adds createdAt + updatedAt automatically
);

// Before saving: replace the plain password with a bcrypt hash.
// We never store real passwords — if the DB leaks, passwords stay secret.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return; // only when it changed
  this.password = await bcrypt.hash(this.password, 10); // 10 = salt rounds
});

// Compare a login attempt with the stored hash
userSchema.methods.matchPassword = function matchPassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// What we send to the frontend (never the password)
userSchema.methods.toPublic = function toPublic() {
  return { _id: this._id, name: this.name, email: this.email };
};

module.exports = mongoose.model('User', userSchema);
