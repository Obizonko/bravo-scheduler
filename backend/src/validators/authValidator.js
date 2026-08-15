const Joi = require('joi');

const pinSchema = Joi.object({
  pin: Joi.string().min(4).max(32).required(),
});

module.exports = { pinSchema };
