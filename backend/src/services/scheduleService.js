const scheduleRepository = require('../repositories/scheduleRepository');
const shiftRepository = require('../repositories/shiftRepository');
const userRepository = require('../repositories/userRepository');
const activityAssignmentRepository = require('../repositories/activityAssignmentRepository');
const masterPlanRepository = require('../repositories/masterPlanRepository');
const auditService = require('./auditService');
const { evaluateAssignment } = require('../domain/rules');
const { activityOccursOn } = require('../domain/time');
const { AUDIT_ACTIONS } = require('../domain/constants');
const { config } = require('../config/env');
const { NotFoundError, ConflictError } = require('../utils/AppError');
const logger = require('../utils/logger');

/**
 * Графік чергувань: звʼязок Users і Shifts плюс правила, за якими це дозволено.
 *
 * Правила рахуються двічі з однакового контексту - спершу як dry-run у check()
 * для підтвердження в UI, потім ще раз у assign(). Другий прогін не зайвий:
 * між перевіркою й підтвердженням стан міг змінитися, і саме він вирішує.
 */
class ScheduleService {
  constructor(repository, shiftRepo, userRepo) {
    this.repository = repository;
    this.shiftRepo = shiftRepo;
    this.userRepo = userRepo;
  }

  async getAll(filter) {
    return this.repository.findAll(filter);
  }

  async getById(id) {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundError('Запис графіка');
    return record;
  }

  /**
   * Усе, що потрібно правилам, за фіксовану кількість запитів: зміни того самого
   * дня беруться одним запитом, а не по одній на кожен запис графіка людини.
   */
  async buildContext(shiftId, userId) {
    const shift = await this.shiftRepo.findById(shiftId);
    if (!shift) throw new NotFoundError('Зміну, вказану в shift_id,');

    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError('Користувача, вказаного в user_id,');

    const sameDateShifts = await this.shiftRepo.findAll({ date: shift.date });
    const sameDateIds = sameDateShifts.map((s) => s.shift_id);
    const sameDateRecords = sameDateIds.length
      ? await this.repository.findAll({ shift_id: { $in: sameDateIds } })
      : [];

    const active = sameDateRecords.filter((r) => r.status !== 'Completed');
    const shiftAssignments = active.filter((r) => String(r.shift_id) === String(shiftId));

    const personShiftIds = new Set(
      active.filter((r) => String(r.user_id) === String(userId)).map((r) => String(r.shift_id))
    );
    const personShifts = sameDateShifts.filter((s) => personShiftIds.has(String(s.shift_id)));

    const myAssignments = await activityAssignmentRepository.findAll({ user_id: userId });
    let personActivities = [];
    if (myAssignments.length > 0) {
      const activityIds = new Set(myAssignments.map((a) => String(a.master_plan_id)));
      const allActivities = await masterPlanRepository.findAll();
      personActivities = allActivities.filter(
        (a) => activityIds.has(String(a.record_id)) && activityOccursOn(a, shift.date)
      );
    }

    return { shift, user, shiftAssignments, personShifts, personActivities };
  }

  /** Dry-run для UI: нічого не змінює, лише повертає вердикт правил. */
  async check(shiftId, userId) {
    const ctx = await this.buildContext(shiftId, userId);
    const result = evaluateAssignment(ctx);
    return { ok: result.ok, violations: result.violations, warnings: result.warnings };
  }

  /**
   * force:true продавлює лише "мʼякі" порушення (напр. перебір за квотою).
   * Порушення зі списку UNOVERRIDABLE не продавлюються ніколи - людина не може
   * бути у двох місцях одночасно, і дозволити це означало б записати в графік
   * завідомо неправдиві дані.
   */
  async assign(data, actor) {
    const { shift_id: shiftId, user_id: userId, force } = data;
    const ctx = await this.buildContext(shiftId, userId);
    const result = evaluateAssignment(ctx);

    if (!result.ok && config.rulesEnforcement === 'block') {
      if (result.hasUnoverridable || !force) {
        throw new ConflictError(result.violations.map((v) => v.message).join('; '));
      }
      logger.warn('Призначення продавлено попри порушення правил', {
        shift_id: shiftId,
        user_id: userId,
        violations: result.violations.map((v) => v.code),
      });
    }

    const record = await this.repository.create({
      shift_id: shiftId,
      user_id: userId,
      status: data.status || 'Assigned',
    });

    logger.info('Співробітника призначено на зміну', {
      record_id: record.record_id,
      shift_id: shiftId,
      user_id: userId,
    });
    await auditService.record(
      actor,
      AUDIT_ACTIONS.SCHEDULE_ASSIGN,
      `${ctx.user.name} → ${ctx.shift.service_type} ${ctx.shift.date} ${ctx.shift.time_start}–${ctx.shift.time_end}`
    );
    return record;
  }

  async updateStatus(id, status) {
    await this.getById(id);
    const updated = await this.repository.update(id, { status });
    logger.info('Оновлено статус запису графіка', { record_id: id, status });
    return updated;
  }

  async remove(id, actor) {
    const record = await this.getById(id);
    await this.repository.delete(id);
    logger.info('Видалено запис графіка', { record_id: id });

    const [user, shift] = await Promise.all([
      this.userRepo.findById(record.user_id),
      this.shiftRepo.findById(record.shift_id),
    ]);
    const who = user ? user.name : 'Невідомо';
    const where = shift
      ? `${shift.service_type} ${shift.date} ${shift.time_start}–${shift.time_end}`
      : 'зміна видалена';
    await auditService.record(actor, AUDIT_ACTIONS.SCHEDULE_REMOVE, `${who} ✕ ${where}`);
    return true;
  }
}

module.exports = new ScheduleService(scheduleRepository, shiftRepository, userRepository);
