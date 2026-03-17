const Domain  = require('../models/Domain');
const Project = require('../models/Project');
const { validationResult } = require('express-validator');

// ── GET /api/domains ──────────────────────────────────────
exports.getDomains = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    const filter = { userId: req.user._id };
    if (projectId) filter.projectId = projectId;

    const domains = await Domain.find(filter)
      .sort({ createdAt: -1 })
      .populate('projectId', 'name')
      .lean();

    res.json({ success: true, data: domains });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/domains/:id ──────────────────────────────────
exports.getDomain = async (req, res, next) => {
  try {
    const domain = await Domain.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    }).populate('projectId', 'name').lean();

    if (!domain) {
      return res.status(404).json({ success: false, message: 'Domain not found' });
    }
    res.json({ success: true, data: domain });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/domains ─────────────────────────────────────
exports.addDomain = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { domain, projectId } = req.body;

    // Verify project ownership
    const project = await Project.findOne({
      _id:    projectId,
      userId: req.user._id,
    });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Check global uniqueness
    const existing = await Domain.findOne({ domain: domain.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This domain is already in use',
      });
    }

    const newDomain = await Domain.create({
      userId:    req.user._id,
      projectId: project._id,
      domain:    domain.toLowerCase(),
    });

    // ── Simulate async DNS verification (30s later) ───────
    setTimeout(async () => {
      try {
        await Domain.findByIdAndUpdate(newDomain._id, {
          status:    'active',
          sslActive: true,
          sslExpiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
          verifiedAt: new Date(),
        });
        console.log(`[DNS] Domain verified: ${domain}`);
      } catch (e) {
        console.error('[DNS] Verification update failed:', e.message);
      }
    }, 30 * 1000);

    res.status(201).json({
      success: true,
      data:    newDomain,
      dns: {
        type:   'CNAME',
        host:   '@',
        value:  'cname.deployflow.app',
        ttl:    3600,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/domains/:id ────────────────────────────────
exports.updateDomain = async (req, res, next) => {
  try {
    const allowed = ['projectId'];
    const updates = {};

    if (req.body.projectId) {
      // Verify new project ownership
      const project = await Project.findOne({
        _id:    req.body.projectId,
        userId: req.user._id,
      });
      if (!project) {
        return res.status(404).json({ success: false, message: 'Project not found' });
      }
      updates.projectId = req.body.projectId;
    }

    const domain = await Domain.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true }
    );

    if (!domain) {
      return res.status(404).json({ success: false, message: 'Domain not found' });
    }
    res.json({ success: true, data: domain });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/domains/:id ───────────────────────────────
exports.deleteDomain = async (req, res, next) => {
  try {
    const domain = await Domain.findOneAndDelete({
      _id:    req.params.id,
      userId: req.user._id,
    });

    if (!domain) {
      return res.status(404).json({ success: false, message: 'Domain not found' });
    }
    res.json({ success: true, message: 'Domain removed' });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/domains/:id/verify ──────────────────────────
// Manual re-trigger DNS check
exports.verifyDomain = async (req, res, next) => {
  try {
    const domain = await Domain.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    });

    if (!domain) {
      return res.status(404).json({ success: false, message: 'Domain not found' });
    }

    // Simulate verification result
    const verified = Math.random() > 0.3; // 70% success rate in mock

    if (verified) {
      domain.status     = 'active';
      domain.sslActive  = true;
      domain.sslExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
      domain.verifiedAt = new Date();
    } else {
      domain.status = 'error';
    }
    await domain.save();

    res.json({
      success:  true,
      verified,
      data:     domain,
      message:  verified
        ? 'Domain verified and SSL provisioned'
        : 'DNS records not found yet. Check your CNAME configuration.',
    });
  } catch (err) {
    next(err);
  }
};
