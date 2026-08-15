/**
 * Базовий клас операційних помилок застосунку.
 * Дозволяє відрізняти очікувані помилки (404, 400 тощо)
 * від непередбачених багів у централізованому error handler'і.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Ресурс') {
    super(`${resource} не знайдено`, 404);
  }
}

class ValidationError extends AppError {
  constructor(details) {
    super('Помилка валідації вхідних даних', 400, details);
  }
}

class ConflictError extends AppError {
  constructor(message = 'Конфлікт даних') {
    super(message, 409);
  }
}

/** Немає дійсного PIN у заголовку X-Admin-Pin (або він більше не чинний). */
class UnauthorizedError extends AppError {
  constructor(message = 'Потрібен вхід за PIN') {
    super(message, 401);
  }
}

/** PIN дійсний, але ролі не вистачає для цієї дії. */
class ForbiddenError extends AppError {
  constructor(message = 'Недостатньо прав для цієї дії') {
    super(message, 403);
  }
}

module.exports = {
  AppError,
  NotFoundError,
  ValidationError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
};
