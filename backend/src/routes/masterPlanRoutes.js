const express = require('express');
const masterPlanController = require('../controllers/masterPlanController');
const validate = require('../middlewares/validate');
const { requireLead } = require('../middlewares/adminAuth');
const {
  createMasterPlanSchema,
  updateMasterPlanSchema,
} = require('../validators/masterPlanValidator');

const router = express.Router();

// Читання відкрите: майстер-план видно всім, він же живить підсвічування
// навантаження на Складі й агенду в модалці людини.
router.get('/', masterPlanController.getAll);
router.get('/:id', masterPlanController.getById);

router.post('/', requireLead, validate(createMasterPlanSchema), masterPlanController.create);
router.put('/:id', requireLead, validate(updateMasterPlanSchema), masterPlanController.update);
router.delete('/:id', requireLead, masterPlanController.remove);

module.exports = router;
