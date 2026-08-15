const { config } = require('../config/env');
const MongoRepository = require('./MongoRepository');

/**
 * Журнал читається лише в одному порядку - найновіші зверху - і завжди з
 * обмеженням, бо росте необмежено. Базовий findAll сортує за createdAt зростаюче,
 * тому тут додано окремий метод замість того, щоб тягнути всю колекцію і
 * розвертати її в памʼяті.
 */
class AuditLogRepository extends MongoRepository {
  async findRecent(limit = 200) {
    const docs = await this.model.find({}).sort({ createdAt: -1 }).limit(limit).exec();
    return docs.map((doc) => doc.toJSON());
  }
}

function createAuditLogRepository() {
  if (config.dbDriver === 'mongo') {
    const AuditLogModel = require('../models/AuditLog');
    return new AuditLogRepository(AuditLogModel, 'Запис журналу');
  }
  throw new Error(`Драйвер БД "${config.dbDriver}" не підтримується для AuditLog`);
}

module.exports = createAuditLogRepository();
