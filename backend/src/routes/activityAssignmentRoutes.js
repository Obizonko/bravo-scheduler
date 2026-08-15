const express = require('express');
const activityAssignmentController = require('../controllers/activityAssignmentController');
const validate = require('../middlewares/validate');
const validateQuery = require('../middlewares/validateQuery');
const { requireLead } = require('../middlewares/adminAuth');
const {
  createAssignmentSchema,
  listAssignmentsQuerySchema,
} = require('../validators/activityAssignmentValidator');

const router = express.Router();

// Читання відкрите: модалка людини показує її активності й без входу.
router.get('/', validateQuery(listAssignmentsQuerySchema), activityAssignmentController.list);

router.post(
  '/',
  requireLead,
  validate(createAssignmentSchema),
  activityAssignmentController.create
);
router.delete('/:id', requireLead, activityAssignmentController.remove);

module.exports = router;
