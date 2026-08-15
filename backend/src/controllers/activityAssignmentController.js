const activityAssignmentService = require('../services/activityAssignmentService');

class ActivityAssignmentController {
  async list(req, res) {
    const assignments = await activityAssignmentService.list(req.validatedQuery);
    res.status(200).json({ success: true, data: assignments });
  }

  async create(req, res) {
    const assignment = await activityAssignmentService.create(req.body, req.actor);
    res.status(201).json({ success: true, data: assignment });
  }

  async remove(req, res) {
    await activityAssignmentService.remove(req.params.id, req.actor);
    res.status(204).send();
  }
}

module.exports = new ActivityAssignmentController();
