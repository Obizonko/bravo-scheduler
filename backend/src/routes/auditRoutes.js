const express = require('express');
const auditController = require('../controllers/auditController');
const { requireSuperAdmin } = require('../middlewares/adminAuth');

const router = express.Router();

// Журнал дій бачить лише супер-адмін - сторінка «Журнал» сама показує заглушку
// решті, але покладатися на клієнтську перевірку не можна.
router.get('/', requireSuperAdmin, auditController.list);

module.exports = router;
