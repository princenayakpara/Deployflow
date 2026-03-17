const User       = require('../models/User');
const { signTokenPair, verifyRefreshToken } = require('../utils/jwtUtils');
const { sendWelcomeEmail } = require('../utils/emailTemplates');
const { validationResult } = require('express-validator');

// ── Helpers ───────────────────────────────────────────────
const deviceInfo = (req) =>
  req.headers['user-agent']?.slice(0, 120) || 'unknown';

const sendAuthResponse = async (res, user, statusCode = 200) => {
  const { accessToken, refreshToken } = signTokenPair(user._id);
  await user.addRefreshToken(refreshToken, deviceInfo({}));

  res.status(statusCode).json({
    success:      true,
    accessToken,
    refreshToken,
    user: {
      id:     user._id,
      name:   user.name,
      email:  user.email,
      avatar: user.avatar,
    },
  });
};

// ── Google OAuth success callback ─────────────────────────
// Called by passport after successful OAuth, then we issue JWTs
exports.googleCallback = async (req, res) => {
  try {
    const user = req.user; // set by passport.authenticate()
    const { accessToken, refreshToken } = signTokenPair(user._id);
    await user.addRefreshToken(refreshToken, deviceInfo(req));

    // Redirect to frontend with tokens in query params
    // (Frontend reads them, stores in memory, then clears URL)
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    res.redirect(
      `${clientUrl}/auth/callback?` +
      `accessToken=${accessToken}&refreshToken=${refreshToken}`
    );
  } catch (err) {
    console.error('[Auth] Google callback error:', err.message);
    res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_failed`);
  }
};

// ── Email/password register ───────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const user = await User.create({ name, email, password });

    // Non-blocking welcome email
    sendWelcomeEmail(user).catch(err =>
      console.error('[Auth] Welcome email error:', err.message)
    );

    await sendAuthResponse(res, user, 201);
  } catch (err) {
    next(err);
  }
};

// ── Email/password login ──────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    // Explicitly select password (excluded by default)
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account suspended' });
    }

    await sendAuthResponse(res, user);
  } catch (err) {
    next(err);
  }
};

// ── Refresh access token ──────────────────────────────────
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token required' });
    }

    // Verify signature
    const decoded = verifyRefreshToken(refreshToken);

    // Check the token exists in the user's token list (rotation check)
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    const tokenExists = user.refreshTokens.some(t => t.token === refreshToken);
    if (!tokenExists) {
      // Possible token reuse attack — clear all tokens
      await user.clearAllRefreshTokens();
      return res.status(401).json({ success: false, message: 'Refresh token reuse detected. Please log in again.' });
    }

    // ── Rotate: remove old, issue new pair ────────────────
    await user.removeRefreshToken(refreshToken);
    const { accessToken, refreshToken: newRefreshToken } = signTokenPair(user._id);
    await user.addRefreshToken(newRefreshToken, deviceInfo(req));

    res.json({
      success:      true,
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Refresh token expired. Please log in again.' });
    }
    next(err);
  }
};

// ── Logout (invalidate current refresh token) ────────────
exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken && req.user) {
      await req.user.removeRefreshToken(refreshToken);
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Logout from all devices ───────────────────────────────
exports.logoutAll = async (req, res, next) => {
  try {
    await req.user.clearAllRefreshTokens();
    res.json({ success: true, message: 'Logged out from all devices' });
  } catch (err) {
    next(err);
  }
};

// ── Get current user profile ──────────────────────────────
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};
