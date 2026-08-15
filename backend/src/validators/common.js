const Joi = require('joi');

/**
 * Спільні примітиви валідації.
 * Дата й час усюди зберігаються рядками у "настінному" форматі, без таймзон -
 * див. backend/src/domain/time.js.
 */

const objectId = Joi.string().hex().length(24).message('має бути коректним MongoDB ObjectId');

const dateStr = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .message('має бути датою у форматі YYYY-MM-DD');

const timeStr = Joi.string()
  .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
  .message('має бути часом у форматі HH:mm');

module.exports = { objectId, dateStr, timeStr };
