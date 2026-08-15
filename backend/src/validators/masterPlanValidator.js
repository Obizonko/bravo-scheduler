const Joi = require('joi');
const { WORKLOAD_LEVELS, ACTIVITY_COLORS } = require('../domain/constants');
const { dateStr, timeStr } = require('./common');

/**
 * date і is_daily взаємовиключні за змістом: щоденна активність не привʼязана
 * до конкретного дня. Тому date дозволяє порожній рядок, а не required.
 */
const createMasterPlanSchema = Joi.object({
  name_of_activity: Joi.string().min(2).max(300).required(),
  date: dateStr.allow('').default(''),
  time_start: timeStr.required(),
  time_end: timeStr.required(),
  workload: Joi.string()
    .valid(...WORKLOAD_LEVELS)
    .default('normal'),
  is_daily: Joi.boolean().default(false),
  color: Joi.string()
    .valid(...ACTIVITY_COLORS)
    .default('blue'),
});

const updateMasterPlanSchema = Joi.object({
  name_of_activity: Joi.string().min(2).max(300),
  date: dateStr.allow(''),
  time_start: timeStr,
  time_end: timeStr,
  workload: Joi.string().valid(...WORKLOAD_LEVELS),
  is_daily: Joi.boolean(),
  color: Joi.string().valid(...ACTIVITY_COLORS),
}).min(1);

module.exports = { createMasterPlanSchema, updateMasterPlanSchema };
