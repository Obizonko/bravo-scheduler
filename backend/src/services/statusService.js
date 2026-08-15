const shiftRepository = require('../repositories/shiftRepository');
const scheduleRepository = require('../repositories/scheduleRepository');
const masterPlanRepository = require('../repositories/masterPlanRepository');
const { hmToMin, coversMoment, activityOccursOn } = require('../domain/time');
const { MONITORED_SERVICES } = require('../domain/constants');

/**
 * Зведений моніторинг: стан кожної служби в конкретний момент.
 *
 * Служба може мати кілька паралельних змін одночасно (слот-колонки Складу/ТЕЦ),
 * тому картка агрегує їх: люди сумуються, квота сумується, час береться як
 * зовнішні межі. Показувати лише першу зміну означало б занижувати і людей, і квоту.
 */

function stateFor(count, quotaMax) {
  if (count > quotaMax) return 'overstaffed';
  if (count < quotaMax) return 'understaffed';
  return 'ok';
}

async function get({ date, at }) {
  const atMin = hmToMin(at);

  const dayShifts = await shiftRepository.findAll({ date });
  const shiftIds = dayShifts.map((s) => s.shift_id);
  const records = shiftIds.length
    ? (await scheduleRepository.findAll({ shift_id: { $in: shiftIds } })).filter(
        (r) => r.status !== 'Completed'
      )
    : [];

  const countByShift = new Map();
  for (const r of records) {
    const key = String(r.shift_id);
    countByShift.set(key, (countByShift.get(key) || 0) + 1);
  }

  const services = MONITORED_SERVICES.map(({ service_type: serviceType }) => {
    const mine = dayShifts
      .filter((s) => s.service_type === serviceType)
      .sort((a, b) => hmToMin(a.time_start) - hmToMin(b.time_start));

    const currentShifts = mine.filter((s) => coversMoment(s, atMin));

    if (currentShifts.length === 0) {
      const next = mine.find((s) => hmToMin(s.time_start) > atMin) || null;
      return {
        service_type: serviceType,
        state: next ? 'unstaffed' : 'closed',
        current: null,
        next: next ? { time_start: next.time_start } : null,
      };
    }

    const count = currentShifts.reduce(
      (sum, s) => sum + (countByShift.get(String(s.shift_id)) || 0),
      0
    );
    const quotaMax = currentShifts.reduce((sum, s) => sum + Number(s.max_people || 0), 0);
    const timeStart = currentShifts
      .map((s) => s.time_start)
      .sort((a, b) => hmToMin(a) - hmToMin(b))[0];
    const timeEnd = currentShifts.map((s) => s.time_end).sort((a, b) => hmToMin(b) - hmToMin(a))[0];

    return {
      service_type: serviceType,
      state: stateFor(count, quotaMax),
      current: { count, quota: { max: quotaMax }, time_start: timeStart, time_end: timeEnd },
      next: null,
    };
  });

  const activities = await masterPlanRepository.findAll();
  const activeActivities = activities
    .filter((a) => activityOccursOn(a, date) && coversMoment(a, atMin))
    .map((a) => ({
      record_id: a.record_id,
      name_of_activity: a.name_of_activity,
      time_start: a.time_start,
      time_end: a.time_end,
    }));

  return { date, at, services, active_activities: activeActivities };
}

module.exports = { get };
