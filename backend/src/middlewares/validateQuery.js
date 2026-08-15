const { ValidationError } = require('../utils/AppError');

/**
 * Те саме, що validate, але для req.query.
 *
 * Окремий middleware, бо частина ендпоінтів (людям на дату/час, тижневий борд,
 * моніторинг) не має тіла взагалі - усі параметри приходять рядком запиту, і
 * без перевірки вони мовчки лягали б у запит до БД як undefined.
 */
function validateQuery(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return next(new ValidationError(details));
    }

    // req.query в Express 5 - getter без сеттера, тому валідований результат
    // кладемо поруч, а не поверх.
    req.validatedQuery = value;
    return next();
  };
}

module.exports = validateQuery;
