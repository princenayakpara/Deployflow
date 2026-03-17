const mongoose = require('mongoose');

const LOG_LEVELS = ['info','success','warn','error','dim'];

const logLineSchema = new mongoose.Schema({
  timestamp: { type: Date,   default: Date.now },
  level:     { type: String, enum: LOG_LEVELS, default: 'info' },
  message:   { type: String, required: true },
}, { _id: false });

const deploymentSchema = new mongoose.Schema(
  {
    projectId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Project',
      required: true,
      index:    true,
    },
    userId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
      index:    true,
    },
    // Status pipeline: queued → building → ready | failed
    status: {
      type:    String,
      enum:    ['queued','building','ready','failed'],
      default: 'queued',
    },
    // Snapshot of project config at time of deploy
    commitHash: {
      type:    String,
      default: null,
    },
    commitMessage: {
      type:    String,
      default: null,
    },
    branch: {
      type:    String,
      default: 'main',
    },
    framework: {
      type:    String,
      default: null,
    },

    buildLogs: {
      type:    [logLineSchema],
      default: [],
    },

    deployedUrl: {
      type:    String,
      default: null,
    },

    // Timing
    queuedAt:   { type: Date, default: Date.now },
    startedAt:  { type: Date, default: null },
    finishedAt: { type: Date, default: null },

    // Build duration in ms
    durationMs: {
      type:    Number,
      default: null,
    },

    // Error message for failed deployments
    errorMessage: {
      type:    String,
      default: null,
    },
  },
  { timestamps: true }
);

// ── Virtual: duration string ───────────────────────────────
deploymentSchema.virtual('durationFormatted').get(function () {
  if (!this.durationMs) return null;
  const s = Math.round(this.durationMs / 1000);
  return s >= 60 ? `${Math.floor(s/60)}m ${s%60}s` : `${s}s`;
});

// ── Indexes ───────────────────────────────────────────────
deploymentSchema.index({ projectId: 1, createdAt: -1 });
deploymentSchema.index({ userId: 1,    createdAt: -1 });
deploymentSchema.index({ status: 1 });

module.exports = mongoose.model('Deployment', deploymentSchema);
