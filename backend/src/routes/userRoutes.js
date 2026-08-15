const express = require('express');
const userController = require('../controllers/userController');
const validate = require('../middlewares/validate');
const { requireLead } = require('../middlewares/adminAuth');
const { createUserSchema, updateUserSchema } = require('../validators/userValidator');

const router = express.Router();

// Читання ростеру відкрите: сторінка «Люди» працює без входу за задумом.
router.get('/', userController.getAll);
router.get('/:id', userController.getById);

// Зміна ролі всередині PUT додатково вимагає супер-адміна - перевірка в
// userService.update, бо решту полів редагує будь-який лід.
router.post('/', requireLead, validate(createUserSchema), userController.create);
router.put('/:id', requireLead, validate(updateUserSchema), userController.update);
router.delete('/:id', requireLead, userController.remove);

module.exports = router;
