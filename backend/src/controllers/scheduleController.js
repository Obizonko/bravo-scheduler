const scheduleService = require('../services/scheduleService');

class ScheduleController {
  async getAll(req, res) {
    const { shift_id: shiftId, user_id: userId, status } = req.query;
    const filter = {};
    if (shiftId) filter.shift_id = shiftId;
    if (userId) filter.user_id = userId;
    if (status) filter.status = status;

    const records = await scheduleService.getAll(filter);
    res.status(200).json({ success: true, data: records });
  }

  /**
   * Dry-run правил перед призначенням. Завжди 200 - навіть коли правила
   * порушено: це не помилка запиту, а його результат, і фронтенд за ним
   * вирішує, чи пропонувати продавити.
   */
  async check(req, res) {
    const result = await scheduleService.check(req.body.shift_id, req.body.user_id);
    res.status(200).json({ success: true, data: result });
  }

  async getById(req, res) {
    const record = await scheduleService.getById(req.params.id);
    res.status(200).json({ success: true, data: record });
  }

  async assign(req, res) {
    const record = await scheduleService.assign(req.body, req.actor);
    res.status(201).json({ success: true, data: record });
  }

  async updateStatus(req, res) {
    const record = await scheduleService.updateStatus(req.params.id, req.body.status);
    res.status(200).json({ success: true, data: record });
  }

  async remove(req, res) {
    await scheduleService.remove(req.params.id, req.actor);
    res.status(204).send();
  }
}

module.exports = new ScheduleController();
