const masterPlanRepository = require('../repositories/masterPlanRepository');
const activityAssignmentRepository = require('../repositories/activityAssignmentRepository');
const auditService = require('./auditService');
const { AUDIT_ACTIONS } = require('../domain/constants');
const { NotFoundError } = require('../utils/AppError');
const logger = require('../utils/logger');

class MasterPlanService {
  constructor(repository) {
    this.repository = repository;
  }

  async getAll(filter) {
    return this.repository.findAll(filter);
  }

  async getById(id) {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundError('Активність');
    return record;
  }

  async create(data, actor) {
    const record = await this.repository.create(data);
    logger.info('Створено активність майстер-плану', { record_id: record.record_id });
    await auditService.record(
      actor,
      AUDIT_ACTIONS.MASTER_PLAN_CREATE,
      `${record.name_of_activity} ${record.is_daily ? 'щодня' : record.date} ${record.time_start}–${record.time_end}`
    );
    return record;
  }

  async update(id, data, actor) {
    const before = await this.getById(id);
    const updated = await this.repository.update(id, data);
    logger.info('Оновлено активність майстер-плану', { record_id: id });

    const renamed = before.name_of_activity !== updated.name_of_activity;
    const summary = renamed
      ? `${before.name_of_activity} → ${updated.name_of_activity}`
      : `${updated.name_of_activity}: ${before.time_start}–${before.time_end} → ${updated.time_start}–${updated.time_end}`;
    await auditService.record(actor, AUDIT_ACTIONS.MASTER_PLAN_UPDATE, summary);
    return updated;
  }

  /** Разом з активністю зникає й участь у ній - інакше лишились би висячі записи. */
  async remove(id, actor) {
    const record = await this.getById(id);
    const assignments = await activityAssignmentRepository.findAll({ master_plan_id: id });
    await Promise.all(assignments.map((a) => activityAssignmentRepository.delete(a.assignment_id)));
    await this.repository.delete(id);
    logger.info('Видалено активність майстер-плану', {
      record_id: id,
      removed_assignments: assignments.length,
    });
    await auditService.record(actor, AUDIT_ACTIONS.MASTER_PLAN_DELETE, record.name_of_activity);
    return true;
  }
}

module.exports = new MasterPlanService(masterPlanRepository);
