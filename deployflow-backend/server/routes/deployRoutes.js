const router = require('express').Router();
const ctrl   = require('../controllers/deployController');
const { protect } = require('../middleware/authMiddleware');
const { deployLimiter } = require('../middleware/rateLimiter');

router.use(protect);

// ── List & trigger ────────────────────────────────────────
router.route('/')
  .get(ctrl.getDeployments)
  .post(deployLimiter, ctrl.triggerDeployment);

// ── Single deployment ─────────────────────────────────────
router.route('/:id')
  .get(ctrl.getDeployment)
  .delete(ctrl.deleteDeployment);

// ── Logs (REST fallback — real-time via WebSocket) ────────
router.get('/:id/logs', ctrl.getDeploymentLogs);

// ── Rollback ──────────────────────────────────────────────
router.post('/:id/rollback', ctrl.rollback);

module.exports = router;
