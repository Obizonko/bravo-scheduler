const crypto = require('crypto');
const userRepository = require('../repositories/userRepository');
const { config } = require('../config/env');
const { UnauthorizedError } = require('../utils/AppError');

/**
 * Легка автентифікація без справжніх облікових записів.
 *
 * Звичайна людина в ростері (role: member) взагалі не має входу - сторінка
 * «Люди» відкрита всім. Обліковий запис зводиться до PIN і зʼявляється лише
 * разом із роллю:
 *   - lead        персональний PIN, генерується при призначенні ролі,
 *                 показується один раз і далі живе в БД лише хешем;
 *   - super_admin спільний PIN з оточення, не привʼязаний до людини в ростері
 *                 (тому user_id/name у відповіді порожні).
 *
 * Сесії на сервері немає: клієнт тримає PIN у sessionStorage вкладки й шле його
 * в X-Admin-Pin на кожен запит.
 */

function hashPin(pin) {
  return crypto.createHmac('sha256', config.auth.pinSecret).update(String(pin)).digest('hex');
}

/** 6 цифр: досить, щоб не збігтися випадково, і достатньо коротко, щоб продиктувати. */
function generatePin() {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Хто стоїть за цим PIN. Повертає null для порожнього/невідомого - викликач
 * сам вирішує, це 401 чи просто анонімний перегляд.
 */
async function resolveActor(pin) {
  if (!pin) return null;

  const superPin = config.auth.superAdminPin;
  if (superPin && String(pin) === String(superPin)) {
    // name лишається порожнім навмисно: цей PIN спільний і не належить нікому з
    // ростеру, а бейдж дописує імʼя лише коли воно є (renderAuthBadge в api.js).
    return { role: 'super_admin', user_id: null, name: null };
  }

  const user = await userRepository.findByPinHash(hashPin(pin));
  if (!user) return null;
  // Роль могли зняти, не прибравши PIN - тоді доступу вже немає.
  if (user.role !== 'lead' && user.role !== 'super_admin') return null;

  return { role: user.role, user_id: user.user_id, name: user.name };
}

async function login(pin) {
  const actor = await resolveActor(pin);
  if (!actor) throw new UnauthorizedError('Невірний PIN');
  return actor;
}

module.exports = { hashPin, generatePin, resolveActor, login };
