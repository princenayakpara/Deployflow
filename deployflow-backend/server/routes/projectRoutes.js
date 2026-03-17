const router  = require('express').Router();
const { body } = require('express-validator');
const ctrl    = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

// All project routes require auth
router.use(protect);

// ── Validation ────────────────────────────────────────────
const createRules = [
  body('name')
    .trim().notEmpty().withMessage('Project name is required')
    .matches(/^[a-z0-9-]+$/).withMessage('Name must be lowercase alphanumeric and hyphens')
    .isLength({ max: 60 }).withMessage('Name too long'),
  body('repoUrl').trim().notEmpty().withMessage('Repository URL is required'),
  body('framework').optional().isIn([
    'Next.js','React','Vue','Svelte','Node.js','Python','Go','Ruby','Other',
  ]).withMessage('Invalid framework'),
];

// ── Routes ────────────────────────────────────────────────
router.route('/')
  .get(ctrl.getProjects)
  .post(createRules, ctrl.createProject);

router.route('/:id')
  .get(ctrl.getProject)
  .patch(ctrl.updateProject)
  .delete(ctrl.deleteProject);

router.get('/:id/stats', ctrl.getProjectStats);

module.exports = router;
