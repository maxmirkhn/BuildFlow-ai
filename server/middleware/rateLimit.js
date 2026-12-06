// ============================================================
//  RATE LIMITS for the auth routes
//
//  In production every request reaches Render through the Vercel
//  /api proxy, so req.ip is a Vercel/Render proxy address shared by
//  all users. Limiting "per req.ip" would lock everyone out together.
//  Instead:
//   - login is limited per EMAIL (stops password guessing on one account)
//   - register is limited per visitor IP taken from the proxy headers
// ============================================================
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

// Best guess at the visitor's IP behind Vercel + Render.
// Vercel sets x-real-ip / x-forwarded-for to the visitor's address.
// These headers can be faked by calling Render directly, but that only
// lets someone skip the register limit; it can't lock out other users.
function clientIp(req) {
  const forwarded = req.get('x-real-ip') || req.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim() || req.ip || 'unknown';
  return ipKeyGenerator(ip); // groups IPv6 addresses by /56 subnet
}

function normalizedEmail(req) {
  const email = req.body?.email;
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

// Turn off the library's req.ip checks: we build our own keys above
const validate = { xForwardedForHeader: false, trustProxy: false, keyGeneratorIpFallback: false };

// 10 failed logins per email per 15 minutes. Successful logins don't count.
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `login:${normalizedEmail(req) || clientIp(req)}`,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
  validate,
});

// 5 new accounts per visitor per hour
const registerLimiter = rateLimit({
  windowMs: ONE_HOUR,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `register:${clientIp(req)}`,
  message: { error: 'Too many accounts created. Please try again in an hour.' },
  validate,
});

module.exports = { loginLimiter, registerLimiter, clientIp };
