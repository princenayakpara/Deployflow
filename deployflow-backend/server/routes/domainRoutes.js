const router  = require('express').Router();
const { body } = require('express-validator');
const ctrl    = require('../controllers/domainController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

const addDomainRules = [
  body('domain')
    .trim().notEmpty().withMessage('Domain is required')
    .matches(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/)
    .withMessage('Invalid domain format (e.g. example.com)'),
  body('projectId').notEmpty().withMessage('projectId is required'),
];

router.route('/')
  .get(ctrl.getDomains)
  .post(addDomainRules, ctrl.addDomain);

router.route('/:id')
  .get(ctrl.getDomain)
  .patch(ctrl.updateDomain)
  .delete(ctrl.deleteDomain);

router.post('/:id/verify', ctrl.verifyDomain);

module.exports = router;
