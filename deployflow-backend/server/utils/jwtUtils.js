const jwt = require('jsonwebtoken');

/**
 * Sign a short-lived access token (default 15m).
 */
const signAccessToken = (userId) =>
  jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );

/**
 * Sign a long-lived refresh token (default 7d).
 */
const signRefreshToken = (userId) =>
  jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

/**
 * Verify an access token. Throws on invalid/expired.
 */
const verifyAccessToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET);

/**
 * Verify a refresh token. Throws on invalid/expired.
 */
const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.JWT_REFRESH_SECRET);

/**
 * Convenience: sign both tokens at once.
 * Returns { accessToken, refreshToken }
 */
const signTokenPair = (userId) => ({
  accessToken:  signAccessToken(userId),
  refreshToken: signRefreshToken(userId),
});

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  signTokenPair,
};
