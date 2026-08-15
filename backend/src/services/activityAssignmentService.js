const activityAssignmentRepository = require('../repositories/activityAssignmentRepository');
const userRepository = require('../repositories/userRepository');
const masterPlanRepository = require('../repositories/masterPlanRepository');
const auditService = require('./auditService');
const { AUDIT_ACTIONS } = require('../domain/constants');
const { NotFoundError } = require('../utils/AppError');
const logger = require('../utils/logger');

/**
 * Участь людей в активностях майстер-плану.
 *
 * Перемикач участі живе у двох місцях (модалка людини і вкладка «Люди» в
 * модалці активності), тому створення зроблено ідемпотентним: повторний POST
 * не падає, а повертає наявний запис. Інакше подвійний клік чи розсинхрон двох
 * відкритих вкладок давав би користувачу помилку на ділі безпечної дії.
 */

async function list(filter = {}) {
  return activityAssignmentRepository.findAll(filter);
}

async function create({ user_id: userId, master_plan_id: activityId }, actor) {
  const [user, activity] = await Promise.all([
    userRepository.findById(userId),
    masterPlanRepository.findById(activityId),
  ]);
  if (!user) throw new NotFoundError('Користувача, вказаного в user_id,');
  if (!activity) throw new NotFoundError('Активність, вказану в master_plan_id,');

  const existing = await activityAssignmentRepository.findAll({
    user_id: userId,
    master_plan_id: activityId,
  });
  if (existing.length > 0) return existing[0];

  const assignment = await activityAssignmentRepository.create({
    user_id: userId,
    master_plan_id: activityId,
  });
  logger.info('Додано участь в активності', { assignment_id: assignment.assignment_id });
  await auditService.record(
    actor,
    AUDIT_ACTIONS.ACTIVITY_ASSIGNMENT_CREATE,
    `${user.name} → ${activity.name_of_activity}`
  );
  return assignment;
}

async function remove(id, actor) {
  const assignment = await activityAssignmentRepository.findById(id);
  if (!assignment) throw new NotFoundError('Участь в активності');

  await activityAssignmentRepository.delete(id);
  logger.info('Прибрано участь в активності', { assignment_id: id });

  const [user, activity] = await Promise.all([
    userRepository.findById(assignment.user_id),
    masterPlanRepository.findById(assignment.master_plan_id),
  ]);
  await auditService.record(
    actor,
    AUDIT_ACTIONS.ACTIVITY_ASSIGNMENT_REMOVE,
    `${user ? user.name : 'Невідомо'} ✕ ${activity ? activity.name_of_activity : 'активність видалена'}`
  );
  return true;
}

module.exports = { list, create, remove };
