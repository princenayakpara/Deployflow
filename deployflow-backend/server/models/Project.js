const mongoose = require('mongoose');

const envVarSchema = new mongoose.Schema({
  key:   { type: String, required: true, trim: true },
  value: { type: String, default: '' },
}, { _id: false });

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
      index:    true,
    },
    name: {
      type:      String,
      required:  [true, 'Project name is required'],
      trim:      true,
      maxlength: [60, 'Project name too long'],
      match:     [/^[a-z0-9-]+$/, 'Name must be lowercase alphanumeric and hyphens only'],
    },
    repoUrl: {
      type:     String,
      required: [true, 'Repository URL is required'],
      trim:     true,
    },
    framework: {
      type:    String,
      default: 'Other',
      enum:    ['Next.js','React','Vue','Svelte','Node.js','Python','Go','Ruby','Other'],
    },
    branch: {
      type:    String,
      default: 'main',
      trim:    true,
    },
    buildCommand: {
      type:    String,
      default: 'npm run build',
      trim:    true,
    },
    outputDir: {
      type:    String,
      default: 'dist',
      trim:    true,
    },
    envVariables: {
      type:    [envVarSchema],
      default: [],
    },
    // Latest deploy snapshot (denormalised for dashboard speed)
    lastDeployedAt: {
      type:    Date,
      default: null,
    },
    lastStatus: {
      type:    String,
      enum:    ['queued','building','ready','failed','idle'],
      default: 'idle',
    },
    deploymentCount: {
      type:    Number,
      default: 0,
    },
    // Deployed URL (set after first successful deploy)
    url: {
      type:    String,
      default: null,
    },
  },
  { timestamps: true }
);

// ── Compound unique: one project name per user ────────────
projectSchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Project', projectSchema);
