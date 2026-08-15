const statusService = require('../services/statusService');

class StatusController {
  async get(req, res) {
    const status = await statusService.get(req.validatedQuery);
    res.status(200).json({ success: true, data: status });
  }
}

module.exports = new StatusController();
