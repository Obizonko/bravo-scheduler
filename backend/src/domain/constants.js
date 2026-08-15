/**
 * Єдине джерело правди для доменних словників.
 * Частина з них дублюється на фронтенді (frontend/js/api.js) - там лежать
 * лише підписи й кольори для рендеру, тут - контрольовані значення для валідації.
 */

const SERVICE_TYPES = ['Склад', 'ТЕЦ', 'Поїздка', 'Зовнішня активність'];

/** Служби, що показуються на зведеному моніторингу, з квотою за замовчуванням. */
const MONITORED_SERVICES = [
  { service_type: 'Склад', default_max: 3 },
  { service_type: 'ТЕЦ', default_max: 2 },
];

/** Скільки паралельних слот-колонок має тижневий календар кожної служби. */
const SERVICE_LANES = { Склад: 3, ТЕЦ: 2, Поїздка: 1, 'Зовнішня активність': 1 };

const ROLES = ['member', 'lead', 'super_admin'];

/**
 * Рівень навантаження активності -> скільки людей рекомендовано.
 * Мусить збігатися з WORKLOAD_HEADCOUNT у frontend/js/weekCalendar.js.
 */
const WORKLOAD_HEADCOUNT = { quiet: 1, normal: 2, peak: 3 };
const WORKLOAD_LEVELS = Object.keys(WORKLOAD_HEADCOUNT);
const DEFAULT_HEADCOUNT = 2;

/** Лише контрольований словник для валідації - самі hex живуть у frontend/js/api.js. */
const ACTIVITY_COLORS = ['blue', 'green', 'pink', 'purple', 'orange', 'yellow', 'teal', 'grey'];

/**
 * Коди порушень правил призначення.
 * UNOVERRIDABLE не продавлюються навіть із force:true - людина фізично не може
 * бути у двох місцях одночасно. Список мусить збігатися з
 * UNOVERRIDABLE_VIOLATION_CODES у frontend/js/api.js.
 */
const VIOLATION_CODES = {
  PERSON_DOUBLE_BOOKED: 'PERSON_DOUBLE_BOOKED',
  PERSON_ON_ACTIVITY: 'PERSON_ON_ACTIVITY',
  SHIFT_FULL: 'SHIFT_FULL',
  ALREADY_ASSIGNED: 'ALREADY_ASSIGNED',
  NOT_A_DRIVER: 'NOT_A_DRIVER',
};

const UNOVERRIDABLE_VIOLATION_CODES = [
  VIOLATION_CODES.PERSON_DOUBLE_BOOKED,
  VIOLATION_CODES.PERSON_ON_ACTIVITY,
];

/** Дії, які пишуться в аудит-журнал. Підписи - у frontend/logs.html. */
const AUDIT_ACTIONS = {
  SHIFT_CREATE: 'shift.create',
  SHIFT_UPDATE: 'shift.update',
  SHIFT_DELETE: 'shift.delete',
  SCHEDULE_ASSIGN: 'schedule.assign',
  SCHEDULE_REMOVE: 'schedule.remove',
  MASTER_PLAN_CREATE: 'master_plan.create',
  MASTER_PLAN_UPDATE: 'master_plan.update',
  MASTER_PLAN_DELETE: 'master_plan.delete',
  ACTIVITY_ASSIGNMENT_CREATE: 'activity_assignment.create',
  ACTIVITY_ASSIGNMENT_REMOVE: 'activity_assignment.remove',
  USER_ROLE_CHANGE: 'user.role_change',
};

module.exports = {
  SERVICE_TYPES,
  MONITORED_SERVICES,
  SERVICE_LANES,
  ROLES,
  WORKLOAD_HEADCOUNT,
  WORKLOAD_LEVELS,
  DEFAULT_HEADCOUNT,
  ACTIVITY_COLORS,
  VIOLATION_CODES,
  UNOVERRIDABLE_VIOLATION_CODES,
  AUDIT_ACTIONS,
};
