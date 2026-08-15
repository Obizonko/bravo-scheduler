const { config } = require('../config/env');
const MongoRepository = require('./MongoRepository');

/**
 * Репозиторій користувачів.
 * Реалізовано поверх MongoDB (Mongoose), але services/controllers
 * залежать лише від інтерфейсу BaseRepository - тому в майбутньому
 * можна додати іншу СУБД, просто повернувши інший клас з тим самим контрактом.
 *
 * pin_hash у схемі має select:false і вирізається в toJSON, тож звичайні
 * findAll/findById його не бачать і не можуть випадково віддати назовні.
 * Робота з ним зібрана тут, у двох явних методах.
 */
class UserRepository extends MongoRepository {
  /** Вхід за PIN: один індексований запит замість перебору всіх адмінів. */
  async findByPinHash(pinHash) {
    if (!pinHash) return null;
    const doc = await this.model.findOne({ pin_hash: pinHash }).exec();
    return doc ? doc.toJSON() : null;
  }

  /** null знімає PIN - так втрачається доступ разом зі зняттям ролі. */
  async setPinHash(id, pinHash) {
    const doc = await this.model.findByIdAndUpdate(id, { pin_hash: pinHash }, { new: true });
    return doc ? doc.toJSON() : null;
  }
}

function createUserRepository() {
  if (config.dbDriver === 'mongo') {
    const UserModel = require('../models/User');
    return new UserRepository(UserModel, 'Користувача');
  }
  throw new Error(`Драйвер БД "${config.dbDriver}" не підтримується для Users`);
}

module.exports = createUserRepository();
