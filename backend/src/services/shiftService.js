const shiftRepository = require('../repositories/shiftRepository');
const scheduleRepository = require('../repositories/scheduleRepository');
const userRepository = require('../repositories/userRepository');
const activityAssignmentRepository = require('../repositories/activityAssignmentRepository');
const masterPlanRepository = require('../repositories/masterPlanRepository');
const auditService = require('./auditService');
const {
  hmToMin,
  endMinOf,
  intervalsOverlap,
  datesBetween,
  activityOccursOn,
} = require('../domain/time');
const { AUDIT_ACTIONS } = require('../domain/constants');
const { NotFoundError } = require('../utils/AppError');
const logger = require('../utils/logger');

/**
 * Збирає {user_id -> [інтервали]} для однієї дати: чужі чергування й активності,
 * у яких людина бере участь. Один прохід по даті замість запиту на кожну людину.
 */
async function buildBusyMapForDate(dateStr) {
  const dayShifts = await shiftRepository.findAll({ date: dateStr });
  const shiftIds = dayShifts.map((s) => s.shift_id);
  const records = shiftIds.length
    ? (await scheduleRepository.findAll({ shift_id: { $in: shiftIds } })).filter(
        (r) => r.status !== 'Completed'
      )
    : [];
  const shiftById = new Map(dayShifts.map((s) => [String(s.shift_id), s]));

  const busy = new Map();
  const push = (userId, entry) => {
    const key = String(userId);
    if (!busy.has(key)) busy.set(key, []);
    busy.get(key).push(entry);
  };

  for (const r of records) {
    const shift = shiftById.get(String(r.shift_id));
    if (shift)
      push(r.user_id, {
        kind: 'shift',
        ref: shift,
        label: `${shift.service_type} ${shift.time_start}–${shift.time_end}`,
      });
  }

  const activities = (await masterPlanRepository.findAll()).filter((a) =>
    activityOccursOn(a, dateStr)
  );
  if (activities.length > 0) {
    const activityIds = new Set(activities.map((a) => String(a.record_id)));
    const assignments = await activityAssignmentRepository.findAll();
    const activityById = new Map(activities.map((a) => [String(a.record_id), a]));
    for (const as of assignments) {
      if (!activityIds.has(String(as.master_plan_id))) continue;
      const act = activityById.get(String(as.master_plan_id));
      push(as.user_id, {
        kind: 'activity',
        ref: act,
        label: `${act.name_of_activity} ${act.time_start}–${act.time_end}`,
      });
    }
  }

  return { busy, dayShifts, records };
}

class ShiftService {
  constructor(repository) {
    this.repository = repository;
  }

  async getAll(filter) {
    return this.repository.findAll(filter);
  }

  async getById(id) {
    const shift = await this.repository.findById(id);
    if (!shift) throw new NotFoundError('Зміну');
    return shift;
  }

  async create(data, actor) {
    const shift = await this.repository.create(data);
    logger.info('Створено нову зміну', { shift_id: shift.shift_id });
    await auditService.record(
      actor,
      AUDIT_ACTIONS.SHIFT_CREATE,
      `${shift.service_type} ${shift.date} ${shift.time_start}–${shift.time_end}`
    );
    return shift;
  }

  async update(id, data, actor) {
    const before = await this.getById(id);
    const updated = await this.repository.update(id, data);
    logger.info('Оновлено зміну', { shift_id: id });
    await auditService.record(
      actor,
      AUDIT_ACTIONS.SHIFT_UPDATE,
      `${updated.service_type} ${updated.date}: ${before.time_start}–${before.time_end} → ${updated.time_start}–${updated.time_end}`
    );
    return updated;
  }

  /** Разом зі зміною зникають і призначення на неї - інакше лишились би висячі записи графіка. */
  async remove(id, actor) {
    const shift = await this.getById(id);
    const records = await scheduleRepository.findAll({ shift_id: id });
    await Promise.all(records.map((r) => scheduleRepository.delete(r.record_id)));
    await this.repository.delete(id);
    logger.info('Видалено зміну', { shift_id: id, removed_assignments: records.length });
    await auditService.record(
      actor,
      AUDIT_ACTIONS.SHIFT_DELETE,
      `${shift.service_type} ${shift.date} ${shift.time_start}–${shift.time_end}`
    );
    return true;
  }

  /**
   * Тижневий зріз для календарів Складу/ТЕЦ/Водіїв: дні діапазону завжди
   * присутні всі, навіть порожні - клієнт малює сітку по них і не має
   * добудовувати відсутні дати сам.
   */
  async getWeekBoard({ date_from: dateFrom, date_to: dateTo, service_type: serviceType }) {
    const shifts = await this.repository.findAll({
      date: { $gte: dateFrom, $lte: dateTo },
      service_type: serviceType,
    });

    const shiftIds = shifts.map((s) => s.shift_id);
    const records = shiftIds.length
      ? (await scheduleRepository.findAll({ shift_id: { $in: shiftIds } })).filter(
          (r) => r.status !== 'Completed'
        )
      : [];

    const people = await userRepository.findAll();
    const userById = new Map(people.map((u) => [String(u.user_id), u]));

    const assigneesByShift = new Map();
    for (const r of records) {
      const key = String(r.shift_id);
      if (!assigneesByShift.has(key)) assigneesByShift.set(key, []);
      const user = userById.get(String(r.user_id));
      assigneesByShift.get(key).push({
        record_id: r.record_id,
        user_id: String(r.user_id),
        name: user ? user.name : 'Невідомо',
        is_driver: user ? user.is_driver : false,
      });
    }

    const byDate = new Map(datesBetween(dateFrom, dateTo).map((d) => [d, []]));
    for (const s of shifts) {
      if (!byDate.has(s.date)) byDate.set(s.date, []);
      byDate.get(s.date).push({ ...s, assignees: assigneesByShift.get(String(s.shift_id)) || [] });
    }

    return {
      days: [...byDate.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, dayShifts]) => ({
          date,
          shifts: dayShifts.sort((a, b) => hmToMin(a.time_start) - hmToMin(b.time_start)),
        })),
      people: people.map((u) => ({ user_id: u.user_id, name: u.name, is_driver: u.is_driver })),
    };
  }

  /**
   * Хто вільний на цю зміну. Недоступність - лише фізичні збіги (інше чергування
   * чи активність у той самий час); квота зміни тут не враховується, бо це
   * властивість зміни, а не людини, і показувати всіх «недоступними» через
   * заповнений слот було б оманливо.
   */
  async getAvailability(shiftId) {
    const shift = await this.getById(shiftId);
    const [people, { busy }] = await Promise.all([
      userRepository.findAll(),
      buildBusyMapForDate(shift.date),
    ]);

    const start = hmToMin(shift.time_start);
    const end = endMinOf(shift);

    return people.map((u) => {
      const entries = (busy.get(String(u.user_id)) || []).filter((e) => {
        if (e.kind === 'shift' && String(e.ref.shift_id) === String(shiftId)) return false;
        return intervalsOverlap(start, end, hmToMin(e.ref.time_start), endMinOf(e.ref));
      });
      return {
        user_id: u.user_id,
        name: u.name,
        is_driver: u.is_driver,
        available: entries.length === 0,
        reason: entries.length ? entries.map((e) => e.label).join(', ') : null,
      };
    });
  }
}

module.exports = new ShiftService(shiftRepository);
module.exports.buildBusyMapForDate = buildBusyMapForDate;
