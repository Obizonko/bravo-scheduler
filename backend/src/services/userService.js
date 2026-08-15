const userRepository = require('../repositories/userRepository');
const authService = require('./authService');
const auditService = require('./auditService');
const { NotFoundError, ForbiddenError } = require('../utils/AppError');
const { AUDIT_ACTIONS } = require('../domain/constants');
const logger = require('../utils/logger');

class UserService {
  constructor(repository) {
    this.repository = repository;
  }

  async getAll() {
    return this.repository.findAll();
  }

  async getById(id) {
    const user = await this.repository.findById(id);
    if (!user) throw new NotFoundError('Користувача');
    return user;
  }

  /** Нова людина завжди member: обліковий запис зʼявляється лише з роллю. */
  async create(data) {
    const user = await this.repository.create({ ...data, role: 'member' });
    logger.info('Створено нового користувача', { user_id: user.user_id });
    return user;
  }

  /**
   * Зміна ролі - єдиний спосіб видати чи забрати доступ.
   *
   * Підвищення до lead генерує персональний PIN: у відповідь він потрапляє
   * рівно один раз (generated_pin), у БД лягає лише хеш, і повторно дістати
   * його неможливо - лише перевидати, знявши й повернувши роль.
   * Зняття ролі стирає хеш, інакше старий PIN лишався б робочим.
   */
  async update(id, data, actor) {
    const existing = await this.getById(id);

    if (data.role !== undefined && data.role !== existing.role) {
      // Роздавати права може лише супер-адмін, хоча решту полів людини
      // редагує будь-який лід - тому перевірка тут, а не на роуті.
      if (!actor || actor.role !== 'super_admin') {
        throw new ForbiddenError('Зміна ролі доступна лише супер-адміну');
      }
      if (existing.role === 'super_admin') {
        throw new ForbiddenError('Роль супер-адміна не змінюється через API');
      }
      if (data.role === 'super_admin') {
        throw new ForbiddenError('Супер-адмін задається через оточення, а не через API');
      }
    }

    const updated = await this.repository.update(id, data);

    if (data.role === undefined || data.role === existing.role) {
      logger.info('Оновлено користувача', { user_id: id });
      return updated;
    }

    let generatedPin = null;
    if (data.role === 'lead') {
      generatedPin = authService.generatePin();
      await this.repository.setPinHash(id, authService.hashPin(generatedPin));
    } else {
      await this.repository.setPinHash(id, null);
    }

    logger.info('Змінено роль користувача', { user_id: id, from: existing.role, to: data.role });
    await auditService.record(
      actor,
      AUDIT_ACTIONS.USER_ROLE_CHANGE,
      `${existing.name}: ${existing.role} → ${data.role}`
    );

    // generated_pin не є полем моделі - це разова частина відповіді.
    return generatedPin ? { ...updated, generated_pin: generatedPin } : updated;
  }

  async remove(id) {
    const existing = await this.getById(id);
    if (existing.role === 'super_admin') {
      throw new ForbiddenError('Супер-адміна не можна видалити');
    }
    await this.repository.delete(id);
    logger.info('Видалено користувача', { user_id: id });
    return true;
  }
}

module.exports = new UserService(userRepository);
