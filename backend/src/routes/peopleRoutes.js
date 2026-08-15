const express = require('express');
const peopleController = require('../controllers/peopleController');
const validateQuery = require('../middlewares/validateQuery');
const { momentQuerySchema, calendarQuerySchema } = require('../validators/peopleValidator');

const router = express.Router();

// Обидва читання відкриті: «Люди» - загальний огляд без входу.
router.get('/', validateQuery(momentQuerySchema), peopleController.list);
router.get('/:id/calendar', validateQuery(calendarQuerySchema), peopleController.calendar);

module.exports = router;
