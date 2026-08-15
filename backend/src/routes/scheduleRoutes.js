const express = require('express');
const scheduleController = require('../controllers/scheduleController');
const validate = require('../middlewares/validate');
const { requireLead } = require('../middlewares/adminAuth');
const {
  createScheduleSchema,
  checkScheduleSchema,
  updateStatusSchema,
} = require('../validators/scheduleValidator');

const router = express.Router();

// Перед '/:id' - інакше 'check' розбереться як ідентифікатор запису.
router.post('/check', requireLead, validate(checkScheduleSchema), scheduleController.check);

router.get('/', scheduleController.getAll);
router.get('/:id', scheduleController.getById);

router.post('/', requireLead, validate(createScheduleSchema), scheduleController.assign);
router.patch(
  '/:id/status',
  requireLead,
  validate(updateStatusSchema),
  scheduleController.updateStatus
);
router.delete('/:id', requireLead, scheduleController.remove);

module.exports = router;
