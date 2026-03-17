const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const refreshTokenSchema = new mongoose.Schema({
  token:     { type: String, required: true },
  deviceInfo:{ type: String, default: 'unknown' },
  createdAt: { type: Date,   default: Date.now, expires: '7d' }, // TTL index
}, { _id: true });

const userSchema = new mongoose.Schema(
  {
    googleId: {
      type:   String,
      sparse: true,
      unique: true,
    },
    email: {
      type:      String,
      required:  [true, 'Email is required'],
      unique:    true,
      lowercase: true,
      trim:      true,
      match:     [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    password: {
      type:   String,
      select: false, // never returned by default
      minlength: [8, 'Password must be at least 8 characters'],
    },
    name: {
      type:    String,
      required:[true, 'Name is required'],
      trim:    true,
      maxlength:[100, 'Name too long'],
    },
    avatar: {
      type:    String,
      default: null,
    },
    // Multi-device refresh tokens — each device keeps its own token
    refreshTokens: [refreshTokenSchema],

    // Soft-delete / suspension
    isActive: {
      type:    Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ── Hash password before save ──────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Instance methods ───────────────────────────────────────
userSchema.methods.comparePassword = async function (candidate) {
  if (!this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.addRefreshToken = async function (token, deviceInfo = 'unknown') {
  // Keep at most 5 devices
  if (this.refreshTokens.length >= 5) {
    this.refreshTokens.shift();
  }
  this.refreshTokens.push({ token, deviceInfo });
  await this.save();
};

userSchema.methods.removeRefreshToken = async function (token) {
  this.refreshTokens = this.refreshTokens.filter(t => t.token !== token);
  await this.save();
};

userSchema.methods.clearAllRefreshTokens = async function () {
  this.refreshTokens = [];
  await this.save();
};

// ── Indexes ───────────────────────────────────────────────
userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 });

module.exports = mongoose.model('User', userSchema);
