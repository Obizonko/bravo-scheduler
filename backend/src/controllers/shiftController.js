const shiftService = require('../services/shiftService');

class ShiftController {
  async getAll(req, res) {
    const { date, service_type: serviceType } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (serviceType) filter.service_type = serviceType;

    const shifts = await shiftService.getAll(filter);
    res.status(200).json({ success: true, data: shifts });
  }

  async getWeekBoard(req, res) {
    const board = await shiftService.getWeekBoard(req.validatedQuery);
    res.status(200).json({ success: true, data: board });
  }

  async getAvailability(req, res) {
    const people = await shiftService.getAvailability(req.params.id);
    res.status(200).json({ success: true, data: people });
  }

  async getById(req, res) {
    const shift = await shiftService.getById(req.params.id);
    res.status(200).json({ success: true, data: shift });
  }

  async create(req, res) {
    const shift = await shiftService.create(req.body, req.actor);
    res.status(201).json({ success: true, data: shift });
  }

  async update(req, res) {
    const shift = await shiftService.update(req.params.id, req.body, req.actor);
    res.status(200).json({ success: true, data: shift });
  }

  async remove(req, res) {
    await shiftService.remove(req.params.id, req.actor);
    res.status(204).send();
  }
}

module.exports = new ShiftController();
