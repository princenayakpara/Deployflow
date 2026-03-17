const Project    = require('../models/Project');
const Deployment = require('../models/Deployment');
const Domain     = require('../models/Domain');
const { validationResult } = require('express-validator');

// ── GET /api/projects ─────────────────────────────────────
exports.getProjects = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, framework } = req.query;

    const filter = { userId: req.user._id };
    if (status)    filter.lastStatus = status;
    if (framework) filter.framework  = framework;

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .lean(),
      Project.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data:    projects,
      meta: {
        total,
        page:       parseInt(page),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/projects/:id ─────────────────────────────────
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    }).lean();

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Attach latest 5 deployments
    const recentDeployments = await Deployment.find({ projectId: project._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-buildLogs')
      .lean();

    // Attach domains
    const domains = await Domain.find({ projectId: project._id }).lean();

    res.json({
      success: true,
      data: { ...project, recentDeployments, domains },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/projects ────────────────────────────────────
exports.createProject = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, repoUrl, framework, branch, buildCommand, outputDir, envVariables } = req.body;

    // Enforce per-user project limit (free tier: 10)
    const count = await Project.countDocuments({ userId: req.user._id });
    if (count >= 10) {
      return res.status(403).json({
        success: false,
        message: 'Free tier project limit reached (10). Upgrade to create more.',
      });
    }

    const project = await Project.create({
      userId: req.user._id,
      name:         name.toLowerCase().replace(/\s+/g, '-'),
      repoUrl,
      framework:    framework || 'Other',
      branch:       branch || 'main',
      buildCommand: buildCommand || 'npm run build',
      outputDir:    outputDir || 'dist',
      envVariables: envVariables || [],
    });

    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/projects/:id ───────────────────────────────
exports.updateProject = async (req, res, next) => {
  try {
    const allowed = ['repoUrl','framework','branch','buildCommand','outputDir','envVariables'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/projects/:id ──────────────────────────────
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findOneAndDelete({
      _id:    req.params.id,
      userId: req.user._id,
    });

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Cascade: remove all deployments and domains
    await Promise.all([
      Deployment.deleteMany({ projectId: project._id }),
      Domain.deleteMany({ projectId: project._id }),
    ]);

    res.json({ success: true, message: 'Project and all associated data deleted' });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/projects/:id/stats ───────────────────────────
exports.getProjectStats = async (req, res, next) => {
  try {
    const project = await Project.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const [total, ready, failed, avgDuration] = await Promise.all([
      Deployment.countDocuments({ projectId: project._id }),
      Deployment.countDocuments({ projectId: project._id, status: 'ready' }),
      Deployment.countDocuments({ projectId: project._id, status: 'failed' }),
      Deployment.aggregate([
        { $match: { projectId: project._id, status: 'ready', durationMs: { $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$durationMs' } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalDeployments: total,
        successRate:      total ? Math.round((ready / total) * 100) : 0,
        failedDeployments: failed,
        avgBuildTimeMs:   avgDuration[0]?.avg ? Math.round(avgDuration[0].avg) : null,
      },
    });
  } catch (err) {
    next(err);
  }
};
