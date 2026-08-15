const Joi = require('joi');
const { objectId } = require('./common');

const createAssignmentSchema = Joi.object({
  user_id: objectId.required(),
  master_plan_id: objectId.required(),
});

/** Обидва фільтри опційні, але разом не використовуються фронтендом. */
const listAssignmentsQuerySchema = Joi.object({
  user_id: objectId,
  master_plan_id: objectId,
});

module.exports = { createAssignmentSchema, listAssignmentsQuerySchema };
