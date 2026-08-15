const Joi = require('joi');

const createUserSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  is_driver: Joi.boolean()
    .truthy('true')
    .truthy('TRUE')
    .falsy('false')
    .falsy('FALSE')
    .default(false),
  telegram_id: Joi.string().allow('', null),
});

/**
 * role приймає лише member/lead. super_admin сюди не входить свідомо: він
 * задається спільним PIN з оточення, а не через API (userService це відхилить,
 * але не пускати таке тіло взагалі - чесніше).
 */
const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(200),
  is_driver: Joi.boolean().truthy('true').truthy('TRUE').falsy('false').falsy('FALSE'),
  telegram_id: Joi.string().allow('', null),
  role: Joi.string().valid('member', 'lead'),
}).min(1);

module.exports = { createUserSchema, updateUserSchema };
