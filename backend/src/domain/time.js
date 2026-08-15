/**
 * Робота з датою й часом як із "настінним" (wall-clock) значенням.
 *
 * Дати зберігаються рядками 'YYYY-MM-DD', час - 'HH:mm', без таймзон. Обчислення
 * днів ідуть через UTC-епоху, а не через локальний Date, щоб переведення
 * годинників не зсувало межі доби. Той самий підхід використано на фронтенді
 * (frontend/js/api.js), тож обидві сторони рахують тижні однаково.
 */

const DAY_MS = 86400000;
const MINUTES_IN_DAY = 1440;

function hmToMin(hm) {
  const [h, m] = String(hm).split(':').map(Number);
  return h * 60 + m;
}

function minToHm(min) {
  const wrapped = ((Math.round(min) % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

function dateToDayIndex(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

function dayIndexToDate(idx) {
  const d = new Date(idx * DAY_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function addDays(dateStr, delta) {
  return dayIndexToDate(dateToDayIndex(dateStr) + delta);
}

/** Усі дати в діапазоні включно. Порожній масив, якщо from пізніше за to. */
function datesBetween(fromStr, toStr) {
  const from = dateToDayIndex(fromStr);
  const to = dateToDayIndex(toStr);
  const out = [];
  for (let i = from; i <= to; i += 1) out.push(dayIndexToDate(i));
  return out;
}

/**
 * Кінець події для порівнянь на осі доби. Подія, що переходить через північ
 * (time_end <= time_start), обрізається на 24:00 - так само, як фронтенд
 * позиціює бари (visualEndMin). Наслідок свідомий: перетини рахуються в межах
 * доби, а "хвіст" після півночі не тягнеться на наступний день.
 */
function endMinOf(item) {
  const start = hmToMin(item.time_start);
  const end = hmToMin(item.time_end);
  return end <= start ? MINUTES_IN_DAY : end;
}

/** Чи перетинаються два інтервали. Дотик кінцями (14:00-15:00 і 15:00-16:00) перетином НЕ вважається. */
function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

/** Чи потрапляє момент atMin у інтервал події. */
function coversMoment(item, atMin) {
  const start = hmToMin(item.time_start);
  return atMin >= start && atMin < endMinOf(item);
}

/** Активність із is_daily повторюється щодня, тож "своєї" дати не має. */
function activityOccursOn(activity, dateStr) {
  return Boolean(activity.is_daily) || activity.date === dateStr;
}

module.exports = {
  MINUTES_IN_DAY,
  hmToMin,
  minToHm,
  dateToDayIndex,
  dayIndexToDate,
  addDays,
  datesBetween,
  endMinOf,
  intervalsOverlap,
  coversMoment,
  activityOccursOn,
};
