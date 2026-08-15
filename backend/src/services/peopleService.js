const userRepository = require('../repositories/userRepository');
const shiftRepository = require('../repositories/shiftRepository');
const scheduleRepository = require('../repositories/scheduleRepository');
const { hmToMin, coversMoment, datesBetween } = require('../domain/time');
const { NotFoundError } = require('../utils/AppError');

/**
 * Сторінка «Люди»: хто де саме зараз (або в довільний момент - дата/час
 * приходять параметрами, бо на сторінці є перемикач). Це загальний перегляд
 * без входу, тому нічого персонального тут не віддається - лише імʼя, роль
 * і поточне/наступне чергування.
 */

/** Чергування однієї дати, згруповані за людиною. Один прохід замість запиту на кожного. */
async function shiftsByUserForDate(dateStr) {
  const dayShifts = await shiftRepository.findAll({ date: dateStr });
  const shiftIds = dayShifts.map((s) => s.shift_id);
  const records = shiftIds.length
    ? (await scheduleRepository.findAll({ shift_id: { $in: shiftIds } })).filter(
        (r) => r.status !== 'Completed'
      )
    : [];

  const shiftById = new Map(dayShifts.map((s) => [String(s.shift_id), s]));
  const byUser = new Map();
  for (const r of records) {
    const shift = shiftById.get(String(r.shift_id));
    if (!shift) continue;
    const key = String(r.user_id);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(shift);
  }
  for (const list of byUser.values())
    list.sort((a, b) => hmToMin(a.time_start) - hmToMin(b.time_start));
  return byUser;
}

/** Відповідь загорнута в { people }, а не голий масив - так її читає index.html. */
async function list({ date, at }) {
  const atMin = hmToMin(at);
  const [people, byUser] = await Promise.all([userRepository.findAll(), shiftsByUserForDate(date)]);

  const rows = people
    .map((u) => {
      const mine = byUser.get(String(u.user_id)) || [];
      const current = mine.find((s) => coversMoment(s, atMin)) || null;
      const next = current ? null : mine.find((s) => hmToMin(s.time_start) > atMin) || null;

      return {
        user_id: u.user_id,
        name: u.name,
        is_driver: u.is_driver,
        role: u.role,
        status: current ? 'on_duty' : 'free',
        current: current
          ? {
              service_type: current.service_type,
              time_start: current.time_start,
              time_end: current.time_end,
            }
          : null,
        next: next ? { service_type: next.service_type, time_start: next.time_start } : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'uk'));

  return { date, at, people: rows };
}

/**
 * Особистий календар людини за діапазон дат. Дні повертаються всі, включно з
 * порожніми - клієнт малює тижневу сітку по них.
 */
async function calendar(userId, { date_from: dateFrom, date_to: dateTo }) {
  const user = await userRepository.findById(userId);
  if (!user) throw new NotFoundError('Користувача');

  const shifts = await shiftRepository.findAll({ date: { $gte: dateFrom, $lte: dateTo } });
  const shiftIds = shifts.map((s) => s.shift_id);
  const records = shiftIds.length
    ? (await scheduleRepository.findAll({ shift_id: { $in: shiftIds }, user_id: userId })).filter(
        (r) => r.status !== 'Completed'
      )
    : [];

  const mine = new Set(records.map((r) => String(r.shift_id)));
  const byDate = new Map(datesBetween(dateFrom, dateTo).map((d) => [d, []]));
  for (const s of shifts) {
    if (!mine.has(String(s.shift_id))) continue;
    if (!byDate.has(s.date)) byDate.set(s.date, []);
    byDate.get(s.date).push({
      shift_id: s.shift_id,
      service_type: s.service_type,
      time_start: s.time_start,
      time_end: s.time_end,
    });
  }

  return {
    user_id: user.user_id,
    name: user.name,
    days: [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, dayShifts]) => ({
        date,
        shifts: dayShifts.sort((a, b) => hmToMin(a.time_start) - hmToMin(b.time_start)),
      })),
  };
}

module.exports = { list, calendar, shiftsByUserForDate };
