const Joi = require('joi');
const { objectId } = require('./common');

const STATUSES = ['Assigned', 'Replacement', 'Completed'];

const createScheduleSchema = Joi.object({
  shift_id: objectId.required(),
  user_id: objectId.required(),
  status: Joi.string()
    .valid(...STATUSES)
    .default('Assigned'),
  // Свідоме продавлювання мʼяких порушень правил (напр. перебору за квотою).
  force: Joi.boolean().default(false),
});

/** Dry-run перед призначенням - те саме тіло, але без status/force. */
const checkScheduleSchema = Joi.object({
  shift_id: objectId.required(),
  user_id: objectId.required(),
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...STATUSES)
    .required(),
});

module.exports = { createScheduleSchema, checkScheduleSchema, updateStatusSchema, STATUSES };
