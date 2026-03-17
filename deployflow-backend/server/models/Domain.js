const mongoose = require('mongoose');

const domainSchema = new mongoose.Schema(
  {
    userId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
      index:    true,
    },
    projectId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Project',
      required: true,
    },
    domain: {
      type:      String,
      required:  [true, 'Domain name is required'],
      lowercase: true,
      trim:      true,
      match:     [
        /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/,
        'Invalid domain format',
      ],
    },
    status: {
      type:    String,
      enum:    ['pending','active','error'],
      default: 'pending',
    },
    sslActive: {
      type:    Boolean,
      default: false,
    },
    sslExpiresAt: {
      type:    Date,
      default: null,
    },
    // CNAME verification token
    verificationToken: {
      type:    String,
      default: () => Math.random().toString(36).substring(2, 12),
    },
    verifiedAt: {
      type:    Date,
      default: null,
    },
  },
  { timestamps: true }
);

// ── A domain can only be assigned to one project globally ─
domainSchema.index({ domain: 1 }, { unique: true });
domainSchema.index({ userId: 1 });
domainSchema.index({ projectId: 1 });

module.exports = mongoose.model('Domain', domainSchema);
