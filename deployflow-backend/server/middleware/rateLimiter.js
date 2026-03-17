const rateLimit = require('express-rate-limit');

// ── Auth routes: strict (login brute-force protection) ────
const authLimiter = rateLimit({
  windowMs:         15 * 60 * 1000, // 15 minutes
  max:              20,
  standardHeaders:  true,
  legacyHeaders:    false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

// ── General API: relaxed ──────────────────────────────────
const apiLimiter = rateLimit({
  windowMs:        60 * 1000, // 1 minute
  max:             120,
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: 'Too many requests, slow down',
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

// ── Deploy trigger: one deploy per 10s per user ───────────
const deployLimiter = rateLimit({
  windowMs:        10 * 1000,
  max:             1,
  keyGenerator:    (req) => req.user?._id?.toString() || req.ip,
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: 'A deployment is already in progress, please wait',
  },
});

module.exports = { authLimiter, apiLimiter, deployLimiter };
