const Deployment = require('../models/Deployment');
const Project    = require('../models/Project');
const User       = require('../models/User');
const { broadcastToDeployment } = require('../config/websocket');
const { sendDeploySuccessEmail, sendDeployFailureEmail } = require('./emailTemplates');

// ── Timing constants (ms) ─────────────────────────────────
const QUEUED_DURATION   = parseInt(process.env.MOCK_QUEUED_DURATION)   || 5000;
const BUILDING_DURATION = parseInt(process.env.MOCK_BUILDING_DURATION) || 15000;

// ── Framework-aware log templates ─────────────────────────
const LOG_SETS = {
  'Next.js': [
    ['info',    'Cloning repository...'],
    ['info',    'Checkout {branch} @ {commit}'],
    ['info',    'Detected framework: Next.js'],
    ['info',    'Node version: 20.x (LTS)'],
    ['info',    'Installing dependencies (npm ci)...'],
    ['dim',     '  added 512 packages in 8s'],
    ['info',    'Running build: next build'],
    ['dim',     '  Compiling... (client and server)'],
    ['dim',     '  ✓ Compiled in 4.2s'],
    ['info',    'Optimizing page routes...'],
    ['dim',     '  Route (app)  /              0.8 kB'],
    ['dim',     '  Route (app)  /dashboard     2.1 kB'],
    ['success', 'Build completed — 14 pages, 0 warnings'],
    ['info',    'Uploading static assets to edge...'],
    ['info',    'Deploying to 27 edge locations...'],
    ['success', '✓ Deployment live at {url}'],
  ],
  'React': [
    ['info',    'Cloning repository...'],
    ['info',    'Checkout {branch} @ {commit}'],
    ['info',    'Detected framework: React (CRA / Vite)'],
    ['info',    'Installing dependencies (npm ci)...'],
    ['dim',     '  added 298 packages in 6s'],
    ['info',    'Running build: npm run build'],
    ['dim',     '  Bundling modules...'],
    ['dim',     '  Tree-shaking unused exports'],
    ['info',    'Generating optimized production bundle...'],
    ['success', 'Build completed — bundle: 248 kB (gzipped: 72 kB)'],
    ['info',    'Deploying to global CDN...'],
    ['success', '✓ Deployment live at {url}'],
  ],
  'Node.js': [
    ['info',    'Cloning repository...'],
    ['info',    'Checkout {branch} @ {commit}'],
    ['info',    'Detected runtime: Node.js'],
    ['info',    'Installing production dependencies...'],
    ['dim',     '  added 124 packages in 3.1s'],
    ['info',    'Running health check...'],
    ['dim',     '  GET /health → 200 OK'],
    ['info',    'Building Docker image...'],
    ['dim',     '  Step 1/6 : FROM node:20-alpine'],
    ['dim',     '  Step 4/6 : COPY . .'],
    ['dim',     '  Step 6/6 : CMD ["node","index.js"]'],
    ['info',    'Pushing image to container registry...'],
    ['info',    'Rolling out to cloud run instances...'],
    ['success', '✓ Deployment live at {url}'],
  ],
  'Python': [
    ['info',    'Cloning repository...'],
    ['info',    'Checkout {branch} @ {commit}'],
    ['info',    'Detected runtime: Python 3.11'],
    ['info',    'Creating virtual environment...'],
    ['info',    'Installing dependencies from requirements.txt...'],
    ['dim',     '  Collecting fastapi==0.104.0'],
    ['dim',     '  Collecting uvicorn==0.24.0'],
    ['dim',     '  Successfully installed 18 packages'],
    ['info',    'Running startup checks: python -c "import app"'],
    ['warn',    'Warning: CUDA not available — using CPU'],
    ['info',    'Building container image...'],
    ['info',    'Deploying to serverless function runtime...'],
    ['success', '✓ Deployment live at {url}'],
  ],
};

const DEFAULT_LOGS = [
  ['info',    'Cloning repository...'],
  ['info',    'Checkout {branch} @ {commit}'],
  ['info',    'Detecting framework...'],
  ['info',    'Installing dependencies...'],
  ['info',    'Running build command...'],
  ['info',    'Uploading artifacts...'],
  ['success', '✓ Deployment live at {url}'],
];

// ── Utility helpers ───────────────────────────────────────
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const randomCommit = () =>
  Math.random().toString(16).slice(2, 9);

const deployedUrl = (projectName) =>
  `${projectName}.deployflow.app`;

/**
 * Emit a log line:
 *  1. Persist to MongoDB
 *  2. Broadcast to WebSocket subscribers
 */
const emitLog = async (deploymentId, level, message) => {
  const line = { timestamp: new Date(), level, message };

  await Deployment.findByIdAndUpdate(deploymentId, {
    $push: { buildLogs: line },
  });

  broadcastToDeployment(deploymentId, {
    type:  'LOG_LINE',
    deploymentId,
    line:  { ...line, timestamp: line.timestamp.toISOString() },
  });
};

/**
 * Emit a status-change event over WebSocket.
 */
const emitStatus = (deploymentId, status) => {
  broadcastToDeployment(deploymentId, {
    type:     'STATUS_CHANGE',
    deploymentId,
    status,
    ts:       new Date().toISOString(),
  });
};

/**
 * Main pipeline runner.
 * Called after a Deployment document is created.
 *
 * Stages
 *  1. QUEUED   (QUEUED_DURATION ms)
 *  2. BUILDING (BUILDING_DURATION ms, streaming logs)
 *  3. READY | FAILED
 */
const runMockBuild = async (deploymentId) => {
  let deployment, project, user;

  try {
    deployment = await Deployment.findById(deploymentId);
    project    = await Project.findById(deployment.projectId);
    user       = await User.findById(deployment.userId);

    if (!deployment || !project || !user) {
      console.error(`[Builder] Missing records for deployment ${deploymentId}`);
      return;
    }

    const commit  = randomCommit();
    const url     = deployedUrl(project.name);
    const logSet  = LOG_SETS[project.framework] || DEFAULT_LOGS;

    // ── STAGE 1: QUEUED ────────────────────────────────────
    console.log(`[Builder] ⏱  Queued  — ${project.name} (${deploymentId})`);
    emitStatus(deploymentId, 'queued');
    await sleep(QUEUED_DURATION);

    // ── STAGE 2: BUILDING ──────────────────────────────────
    await Deployment.findByIdAndUpdate(deploymentId, {
      status:     'building',
      startedAt:  new Date(),
      commitHash: commit,
      branch:     project.branch,
      framework:  project.framework,
    });
    await Project.findByIdAndUpdate(project._id, { lastStatus: 'building' });

    emitStatus(deploymentId, 'building');
    console.log(`[Builder] 🔨 Building — ${project.name}`);

    // Stream logs spaced across BUILDING_DURATION
    const logInterval = Math.floor(BUILDING_DURATION / (logSet.length + 1));
    for (const [level, rawMsg] of logSet) {
      await sleep(logInterval);
      const msg = rawMsg
        .replace('{branch}', project.branch)
        .replace('{commit}', commit)
        .replace('{url}', url);
      await emitLog(deploymentId, level, msg);
    }

    // ── STAGE 3: READY ────────────────────────────────────
    const finishedAt = new Date();
    const startedAt  = (await Deployment.findById(deploymentId)).startedAt;
    const durationMs = finishedAt - startedAt;

    await Deployment.findByIdAndUpdate(deploymentId, {
      status:      'ready',
      finishedAt,
      durationMs,
      deployedUrl: url,
    });
    await Project.findByIdAndUpdate(project._id, {
      lastStatus:      'ready',
      lastDeployedAt:  finishedAt,
      url,
      $inc: { deploymentCount: 1 },
    });

    emitStatus(deploymentId, 'ready');
    console.log(`[Builder] ✅ Ready   — ${project.name} → https://${url} (${Math.round(durationMs/1000)}s)`);

    // ── Send success email (non-blocking) ─────────────────
    const updatedDeploy = await Deployment.findById(deploymentId);
    sendDeploySuccessEmail(user, updatedDeploy, project).catch(err =>
      console.error('[Builder] Success email error:', err.message)
    );

  } catch (err) {
    console.error(`[Builder] ❌ Build failed for ${deploymentId}:`, err.message);

    try {
      const errorMsg = `Build failed: ${err.message}`;
      await emitLog(deploymentId, 'error', errorMsg);

      await Deployment.findByIdAndUpdate(deploymentId, {
        status:       'failed',
        finishedAt:   new Date(),
        errorMessage: errorMsg,
      });
      if (project) {
        await Project.findByIdAndUpdate(project._id, { lastStatus: 'failed' });
      }

      emitStatus(deploymentId, 'failed');

      if (user && project) {
        const failedDeploy = await Deployment.findById(deploymentId);
        sendDeployFailureEmail(user, failedDeploy, project).catch(() => {});
      }
    } catch (saveErr) {
      console.error('[Builder] Failed to save error state:', saveErr.message);
    }
  }
};

module.exports = { runMockBuild };
