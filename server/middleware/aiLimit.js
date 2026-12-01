const User = require('../models/User');

// Max AI generations per user per day. Protects your FREE Gemini quota:
// without this, one person could use up the whole day's limit.
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 5;

const today = () => new Date().toISOString().slice(0, 10); // "2026-11-17"

// Runs after protect (needs req.user). Uses 1 credit, or answers 429.
async function aiLimit(req, res, next) {
  const userId = req.user._id;
  const day = today();

  // New day? Reset the counter to 0.
  await User.updateOne(
    { _id: userId, 'aiUsage.date': { $ne: day } },
    { $set: { aiUsage: { date: day, count: 0 } } },
  );

  // Add 1 ONLY IF still under the limit. Doing check + add in one database
  // operation means two fast requests can't both sneak past the limit.
  const updated = await User.findOneAndUpdate(
    { _id: userId, 'aiUsage.date': day, 'aiUsage.count': { $lt: DAILY_LIMIT } },
    { $inc: { 'aiUsage.count': 1 } },
  );

  if (!updated) {
    return res.status(429).json({
      error: `You reached today's limit of ${DAILY_LIMIT} AI generations. Come back tomorrow!`,
    });
  }

  // If the AI fails, the controller calls this to give the credit back
  req.refundAiCredit = () =>
    User.updateOne({ _id: userId, 'aiUsage.date': day }, { $inc: { 'aiUsage.count': -1 } });

  next();
}

module.exports = { aiLimit, DAILY_LIMIT };
