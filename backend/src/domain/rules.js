const {
  VIOLATION_CODES,
  UNOVERRIDABLE_VIOLATION_CODES,
  WORKLOAD_HEADCOUNT,
  DEFAULT_HEADCOUNT,
} = require('./constants');
const { hmToMin, endMinOf, intervalsOverlap, activityOccursOn } = require('./time');

/**
 * Чисті правила призначення людини на зміну - без БД і без Express.
 * Викликається двічі з тими самими даними: спершу як dry-run для
 * POST /schedule/check, потім при самому POST /schedule. Тому тут немає
 * побічних ефектів, лише обчислення.
 *
 * violations - жорсткі порушення (блокують; частину можна продавити force:true),
 * warnings - м'які зауваження, які ніколи не блокують.
 */

function isUnoverridable(code) {
  return UNOVERRIDABLE_VIOLATION_CODES.includes(code);
}

/**
 * @param {object} ctx
 * @param {object} ctx.shift              зміна, куди призначаємо
 * @param {object} ctx.user               кого призначаємо
 * @param {object[]} ctx.shiftAssignments активні записи графіка цієї зміни
 * @param {object[]} ctx.personShifts     інші зміни цієї людини в ту саму дату
 * @param {object[]} ctx.personActivities активності майстер-плану, де людина бере участь у цю дату
 */
function evaluateAssignment({ shift, user, shiftAssignments, personShifts, personActivities }) {
  const violations = [];
  const warnings = [];

  const start = hmToMin(shift.time_start);
  const end = endMinOf(shift);

  if (shiftAssignments.some((r) => String(r.user_id) === String(user.user_id))) {
    violations.push({
      code: VIOLATION_CODES.ALREADY_ASSIGNED,
      message: `${user.name} вже призначений(а) на цю зміну`,
    });
  }

  // Людина фізично не може бути у двох місцях одночасно - не продавлюється.
  const conflicting = personShifts.filter(
    (s) =>
      String(s.shift_id) !== String(shift.shift_id) &&
      intervalsOverlap(start, end, hmToMin(s.time_start), endMinOf(s))
  );
  if (conflicting.length > 0) {
    const where = conflicting
      .map((s) => `${s.service_type} ${s.time_start}–${s.time_end}`)
      .join(', ');
    violations.push({
      code: VIOLATION_CODES.PERSON_DOUBLE_BOOKED,
      message: `${user.name} у цей час уже на іншому чергуванні: ${where}`,
    });
  }

  const busyActivities = personActivities.filter((a) =>
    intervalsOverlap(start, end, hmToMin(a.time_start), endMinOf(a))
  );
  if (busyActivities.length > 0) {
    const where = busyActivities
      .map((a) => `${a.name_of_activity} ${a.time_start}–${a.time_end}`)
      .join(', ');
    violations.push({
      code: VIOLATION_CODES.PERSON_ON_ACTIVITY,
      message: `${user.name} у цей час бере участь в активності: ${where}`,
    });
  }

  // Перебір за квотою - продавлюється свідомим рішенням адміна.
  if (shift.max_people && shiftAssignments.length >= Number(shift.max_people)) {
    violations.push({
      code: VIOLATION_CODES.SHIFT_FULL,
      message: `На зміні вже ${shiftAssignments.length} з ${shift.max_people} - місць немає`,
    });
  }

  if (shift.service_type === 'Поїздка' && !user.is_driver) {
    warnings.push({
      code: VIOLATION_CODES.NOT_A_DRIVER,
      message: `${user.name} не позначений(а) як водій`,
    });
  }

  return {
    ok: violations.length === 0,
    violations,
    warnings,
    hasUnoverridable: violations.some((v) => isUnoverridable(v.code)),
  };
}

/**
 * Рекомендована кількість людей у кожен проміжок доби за перетином з активностями
 * майстер-плану. Кілька активностей одночасно - береться НАЙБІЛЬШИЙ headcount,
 * а не сума. Дзеркалить computeHeadcountSegments у frontend/js/weekCalendar.js.
 */
function headcountSegmentsForDate(activities, dateStr) {
  const relevant = activities
    .filter((a) => activityOccursOn(a, dateStr))
    .map((a) => ({
      start: hmToMin(a.time_start),
      end: endMinOf(a),
      headcount: WORKLOAD_HEADCOUNT[a.workload],
    }))
    .filter((a) => a.headcount !== undefined);

  if (relevant.length === 0) return [{ start: 0, end: 1440, headcount: DEFAULT_HEADCOUNT }];

  const breakpoints = new Set([0, 1440]);
  relevant.forEach((a) => {
    breakpoints.add(a.start);
    breakpoints.add(a.end);
  });
  const sorted = [...breakpoints].sort((a, b) => a - b);

  const segments = [];
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const segStart = sorted[i];
    const segEnd = sorted[i + 1];
    if (segStart >= segEnd) continue;
    const mid = (segStart + segEnd) / 2;
    const covering = relevant.filter((a) => a.start <= mid && a.end > mid);
    const headcount =
      covering.length > 0 ? Math.max(...covering.map((a) => a.headcount)) : DEFAULT_HEADCOUNT;
    segments.push({ start: segStart, end: segEnd, headcount });
  }

  const merged = [];
  for (const seg of segments) {
    const last = merged[merged.length - 1];
    if (last && last.headcount === seg.headcount && last.end === seg.start) last.end = seg.end;
    else merged.push({ ...seg });
  }
  return merged;
}

module.exports = { evaluateAssignment, headcountSegmentsForDate, isUnoverridable };
