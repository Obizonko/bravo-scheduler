const peopleService = require('../services/peopleService');

class PeopleController {
  async list(req, res) {
    const people = await peopleService.list(req.validatedQuery);
    res.status(200).json({ success: true, data: people });
  }

  async calendar(req, res) {
    const calendar = await peopleService.calendar(req.params.id, req.validatedQuery);
    res.status(200).json({ success: true, data: calendar });
  }
}

module.exports = new PeopleController();
