const Joi = require('joi');
const { dateStr, timeStr } = require('./common');

/**
 * date/at приходять з фронтенду завжди (сторінка «Люди» і моніторинг ставлять
 * поточні значення при завантаженні), але дефолти лишені навмисно: без них
 * ручний виклик без параметрів мовчки повертав би порожній результат.
 */
const momentQuerySchema = Joi.object({
  date: dateStr.default(() => new Date().toISOString().slice(0, 10)),
  at: timeStr.default('00:00'),
});

const calendarQuerySchema = Joi.object({
  date_from: dateStr.required(),
  date_to: dateStr.required(),
});

module.exports = { momentQuerySchema, calendarQuerySchema };
