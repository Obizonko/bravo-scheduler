const authService = require('../services/authService');
const { UnauthorizedError, ForbiddenError } = require('../utils/AppError');

/**
 * Розбір заголовка X-Admin-Pin у req.actor.
 *
 * Ставиться глобально й НЕ блокує анонімів: більшість читань (сторінка «Люди»,
 * моніторинг, календарі) відкриті без входу за задумом. Обмежують уже
 * requireLead/requireSuperAdmin на конкретних роутах.
 */
async function attachActor(req, res, next) {
  req.actor = await authService.resolveActor(req.header('X-Admin-Pin'));
  next();
}

/** Дії з ростером, змінами й призначеннями - голова команди або супер-адмін. */
function requireLead(req, res, next) {
  if (!req.actor) return next(new UnauthorizedError());
  if (req.actor.role !== 'lead' && req.actor.role !== 'super_admin') {
    return next(new ForbiddenError());
  }
  return next();
}

/** Ролі та журнал дій - лише супер-адмін. */
function requireSuperAdmin(req, res, next) {
  if (!req.actor) return next(new UnauthorizedError());
  if (req.actor.role !== 'super_admin') {
    return next(new ForbiddenError('Ця дія доступна лише супер-адміну'));
  }
  return next();
}

module.exports = { attachActor, requireLead, requireSuperAdmin };
