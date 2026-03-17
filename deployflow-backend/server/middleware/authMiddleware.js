const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect routes — verifies the Bearer access token.
 * Attaches req.user (lean user doc) on success.
 */
const protect = async (req, res, next) => {
  try {
    // ── Extract token from Authorization header ────────────
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    // ── Verify signature + expiry ──────────────────────────
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ── Load user (skip refreshTokens for speed) ──────────
    const user = await User.findById(decoded.id).select('-refreshTokens');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account suspended' });
    }

    req.user = user;
    next();

  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Access token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

/**
 * Optional auth — attaches req.user if a valid token is present,
 * but does not block the request if there's no token.
 */
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

  try {
    const token   = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user      = await User.findById(decoded.id).select('-refreshTokens');
  } catch {
    // Silently ignore invalid / expired token
  }
  next();
};

module.exports = { protect, optionalAuth };
