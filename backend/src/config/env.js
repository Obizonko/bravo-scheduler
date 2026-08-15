require('dotenv').config();

/**
 * Централізована конфігурація застосунку.
 * Всі змінні середовища читаються тільки тут - решта коду
 * імпортує вже готовий обʼєкт config.
 */
const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  apiPrefix: process.env.API_PREFIX || '/api/v1',

  dbDriver: process.env.DB_DRIVER || 'mongo',

  mongo: {
    uri: process.env.MONGO_URI,
  },

  log: {
    level: process.env.LOG_LEVEL || 'info',
  },

  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  },

  auth: {
    // Спільний PIN супер-адміна: не привʼязаний до людини в ростері, тому живе
    // в оточенні, а не в БД. PIN-и лідів навпаки персональні й генеруються.
    superAdminPin: process.env.SUPER_ADMIN_PIN || '',
    // Сіль для HMAC над PIN-ами лідів. У БД лягає лише хеш, тож дамп бази не
    // видає чинних PIN-ів. Зміна секрету робить усі видані PIN-и недійсними.
    pinSecret: process.env.PIN_SECRET || 'bravo-local-dev-secret',
  },

  // 'block' - жорсткі порушення правил відхиляються (частину можна продавити
  // force:true), 'warn' - лише логуються. Фронтенд розрахований на 'block'.
  rulesEnforcement: process.env.RULES_ENFORCEMENT || 'block',
};

/** Значення, з якими не можна виходити в продакшн - вони є в репозиторії. */
const DEV_DEFAULTS = {
  superAdminPin: ['4242'],
  pinSecret: ['bravo-local-dev-secret'],
};

/**
 * У продакшні порожній або тестовий PIN означав би, що вхід адміна або
 * вимкнено, або відкритий кожному, хто читав репозиторій. Краще не стартувати
 * взагалі, ніж мовчки підняти застосунок із дірою.
 */
function assertProductionSecrets() {
  if (config.env !== 'production') return;

  const problems = [];
  if (!config.auth.superAdminPin) problems.push('SUPER_ADMIN_PIN не задано');
  else if (DEV_DEFAULTS.superAdminPin.includes(config.auth.superAdminPin)) {
    problems.push('SUPER_ADMIN_PIN має тестове значення з репозиторію');
  }

  if (!config.auth.pinSecret) problems.push('PIN_SECRET не задано');
  else if (DEV_DEFAULTS.pinSecret.includes(config.auth.pinSecret)) {
    problems.push('PIN_SECRET має тестове значення з репозиторію');
  }

  if (problems.length > 0) {
    throw new Error(`Небезпечна конфігурація для NODE_ENV=production: ${problems.join('; ')}`);
  }
}

function assertRequiredConfig() {
  if (config.dbDriver !== 'mongo') {
    throw new Error(`Драйвер БД "${config.dbDriver}" не підтримується`);
  }
  if (!config.mongo.uri) {
    throw new Error('Відсутня обовʼязкова змінна середовища для MongoDB: MONGO_URI');
  }
  assertProductionSecrets();
}

module.exports = { config, assertRequiredConfig };
