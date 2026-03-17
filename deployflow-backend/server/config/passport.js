const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');
const { sendWelcomeEmail } = require('../utils/emailTemplates');

passport.use(
  new GoogleStrategy(
    {
      clientID:     process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL:  process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email      = profile.emails[0].value;
        const avatar     = profile.photos[0]?.value || null;
        const googleId   = profile.id;
        const name       = profile.displayName;

        // ── Find existing user by googleId or email ────────
        let user = await User.findOne({
          $or: [{ googleId }, { email }],
        });

        if (user) {
          // Attach googleId if user signed up via email before
          if (!user.googleId) {
            user.googleId = googleId;
            user.avatar   = avatar;
            await user.save();
          }
          return done(null, user);
        }

        // ── New user: create & send welcome email ──────────
        user = await User.create({ googleId, email, name, avatar });

        // Fire-and-forget welcome email (don't block OAuth flow)
        sendWelcomeEmail(user).catch(err =>
          console.error('Welcome email failed:', err.message)
        );

        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }
  )
);

// Slim session — store only user id
passport.serializeUser((user, done) => done(null, user._id));

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id).select('-refreshTokens');
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});
