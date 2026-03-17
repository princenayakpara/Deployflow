const router   = require('express').Router();
const passport = require('passport');
const { body } = require('express-validator');
const authCtrl = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// ── Validation rules ──────────────────────────────────────
const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// ── Google OAuth ──────────────────────────────────────────
// Step 1: redirect to Google consent screen
router.get('/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
  })
);

// Step 2: Google redirects here after consent
router.get('/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${process.env.CLIENT_URL}/login?error=google_failed`,
    session: false,    // We use JWT, not sessions after this point
  }),
  authCtrl.googleCallback
);

// ── Email / password ──────────────────────────────────────
router.post('/register', registerRules, authCtrl.register);
router.post('/login',    loginRules,    authCtrl.login);

// ── Token management ──────────────────────────────────────
router.post('/refresh', authCtrl.refreshToken);
router.post('/logout',  protect, authCtrl.logout);
router.post('/logout-all', protect, authCtrl.logoutAll);

// ── Profile ───────────────────────────────────────────────
router.get('/me', protect, authCtrl.getMe);

module.exports = router;
