const Joi = require('joi');
const { SERVICE_TYPES } = require('../domain/constants');
const { dateStr, timeStr } = require('./common');

/**
 * min_people має дефолт, а не required: тижневий календар створює слот одним
 * кліком і шле лише max_people (createShift у frontend/js/weekCalendar.js).
 */
const createShiftSchema = Joi.object({
  date: dateStr.required(),
  time_start: timeStr.required(),
  time_end: timeStr.required(),
  workload: Joi.string().allow('', null),
  service_type: Joi.string()
    .valid(...SERVICE_TYPES)
    .required(),
  min_people: Joi.number().integer().min(0).default(0),
  max_people: Joi.number().integer().min(0).default(1),
  lane: Joi.number().integer().min(0).default(0),
});

const updateShiftSchema = Joi.object({
  date: dateStr,
  time_start: timeStr,
  time_end: timeStr,
  workload: Joi.string().allow('', null),
  service_type: Joi.string().valid(...SERVICE_TYPES),
  min_people: Joi.number().integer().min(0),
  max_people: Joi.number().integer().min(0),
  lane: Joi.number().integer().min(0),
}).min(1);

const weekBoardQuerySchema = Joi.object({
  date_from: dateStr.required(),
  date_to: dateStr.required(),
  service_type: Joi.string()
    .valid(...SERVICE_TYPES)
    .required(),
});

module.exports = { createShiftSchema, updateShiftSchema, weekBoardQuerySchema, SERVICE_TYPES };
