const express = require('express');
const shiftController = require('../controllers/shiftController');
const validate = require('../middlewares/validate');
const validateQuery = require('../middlewares/validateQuery');
const { requireLead } = require('../middlewares/adminAuth');
const {
  createShiftSchema,
  updateShiftSchema,
  weekBoardQuerySchema,
} = require('../validators/shiftValidator');

const router = express.Router();

// Літеральні шляхи мусять стояти перед '/:id', інакше Express приймає
// 'week-board' за ідентифікатор зміни й запит падає на валідації ObjectId.
router.get('/week-board', validateQuery(weekBoardQuerySchema), shiftController.getWeekBoard);

router.get('/', shiftController.getAll);
router.get('/:id', shiftController.getById);
router.get('/:id/availability', requireLead, shiftController.getAvailability);

router.post('/', requireLead, validate(createShiftSchema), shiftController.create);
router.put('/:id', requireLead, validate(updateShiftSchema), shiftController.update);
router.delete('/:id', requireLead, shiftController.remove);

module.exports = router;
