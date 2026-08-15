const express = require('express');
const statusController = require('../controllers/statusController');
const validateQuery = require('../middlewares/validateQuery');
const { momentQuerySchema } = require('../validators/peopleValidator');

const router = express.Router();

router.get('/', validateQuery(momentQuerySchema), statusController.get);

module.exports = router;
