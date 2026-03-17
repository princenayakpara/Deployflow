const Deployment    = require('../models/Deployment');
const Project       = require('../models/Project');
const { runMockBuild } = require('../utils/mockBuilder');

// ── GET /api/deployments ──────────────────────────────────
exports.getDeployments = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, projectId, status } = req.query;

    const filter = { userId: req.user._id };
    if (projectId) filter.projectId = projectId;
    if (status)    filter.status    = status;

    const [deployments, total] = await Promise.all([
      Deployment.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .select('-buildLogs')           // omit logs from list view
        .populate('projectId', 'name framework')
        .lean(),
      Deployment.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data:    deployments,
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

// ── GET /api/deployments/:id ──────────────────────────────
exports.getDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    })
      .populate('projectId', 'name framework branch')
      .lean();

    if (!deployment) {
      return res.status(404).json({ success: false, message: 'Deployment not found' });
    }

    res.json({ success: true, data: deployment });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/deployments/:id/logs ─────────────────────────
// REST fallback for clients that don't use WebSocket
exports.getDeploymentLogs = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    }).select('buildLogs status').lean();

    if (!deployment) {
      return res.status(404).json({ success: false, message: 'Deployment not found' });
    }

    res.json({
      success: true,
      data: {
        logs:      deployment.buildLogs,
        status:    deployment.status,
        streaming: ['queued','building'].includes(deployment.status),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/deployments ─────────────────────────────────
// Trigger a new deployment for a project
exports.triggerDeployment = async (req, res, next) => {
  try {
    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'projectId is required' });
    }

    // Ownership check
    const project = await Project.findOne({
      _id:    projectId,
      userId: req.user._id,
    });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Block if another deploy is already in progress
    const inFlight = await Deployment.findOne({
      projectId,
      status: { $in: ['queued', 'building'] },
    });
    if (inFlight) {
      return res.status(409).json({
        success: false,
        message: 'A deployment is already in progress for this project',
        deploymentId: inFlight._id,
      });
    }

    // Create the deployment record
    const deployment = await Deployment.create({
      projectId: project._id,
      userId:    req.user._id,
      status:    'queued',
      branch:    project.branch,
      framework: project.framework,
    });

    // Update project snapshot
    await Project.findByIdAndUpdate(project._id, { lastStatus: 'queued' });

    // ── Kick off async mock build (does NOT await — returns immediately) ──
    setImmediate(() => runMockBuild(deployment._id.toString()));

    res.status(202).json({
      success:  true,
      message:  'Deployment queued',
      data: {
        deploymentId: deployment._id,
        status:       'queued',
        wsMessage: {
          type:         'SUBSCRIBE_DEPLOYMENT',
          deploymentId: deployment._id,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/deployments/:id/rollback ────────────────────
// Re-trigger a past successful deployment
exports.rollback = async (req, res, next) => {
  try {
    const source = await Deployment.findOne({
      _id:    req.params.id,
      userId: req.user._id,
      status: 'ready',
    });

    if (!source) {
      return res.status(404).json({
        success: false,
        message: 'Deployment not found or not in ready state',
      });
    }

    const project = await Project.findById(source.projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Create a new deployment seeded from the source commit
    const rollbackDeploy = await Deployment.create({
      projectId:     project._id,
      userId:        req.user._id,
      status:        'queued',
      branch:        source.branch,
      framework:     source.framework,
      commitHash:    source.commitHash,
      commitMessage: `Rollback to ${source.commitHash?.slice(0, 7)}`,
    });

    await Project.findByIdAndUpdate(project._id, { lastStatus: 'queued' });

    setImmediate(() => runMockBuild(rollbackDeploy._id.toString()));

    res.status(202).json({
      success: true,
      message: 'Rollback deployment queued',
      data: {
        deploymentId: rollbackDeploy._id,
        status:       'queued',
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/deployments/:id ───────────────────────────
exports.deleteDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOneAndDelete({
      _id:    req.params.id,
      userId: req.user._id,
      status: { $nin: ['queued', 'building'] }, // can't delete in-progress
    });

    if (!deployment) {
      return res.status(404).json({
        success: false,
        message: 'Deployment not found or currently in progress',
      });
    }

    res.json({ success: true, message: 'Deployment deleted' });
  } catch (err) {
    next(err);
  }
};
