const auditLogRepository = require('../repositories/auditLogRepository');
const logger = require('../utils/logger');

/**
 * Журнал дій адмінів.
 *
 * record() навмисно ніколи не кидає: журнал - це побічний ефект, і збій запису
 * в нього не повинен відкочувати вже виконану дію (створену зміну, призначення).
 * Помилка йде в логи застосунку.
 */
const ROLE_LABEL = { super_admin: 'Супер-адмін', lead: 'Адмін' };

/**
 * Імені може не бути: спільний PIN супер-адміна не привʼязаний до людини в
 * ростері. Тоді підписуємо дію роллю - «Невідомо» в журналі означало б збій,
 * а не штатний випадок.
 */
function actorLabel(actor) {
  if (!actor) return 'Невідомо';
  return actor.name || ROLE_LABEL[actor.role] || 'Невідомо';
}

async function record(actor, action, summary) {
  try {
    await auditLogRepository.create({
      action,
      actor_id: actor && actor.user_id ? actor.user_id : null,
      actor_name: actorLabel(actor),
      summary,
    });
  } catch (err) {
    logger.error('Не вдалося записати дію в журнал', { action, error: err.message });
  }
}

async function list(limit = 200) {
  return auditLogRepository.findRecent(limit);
}

module.exports = { record, list };
