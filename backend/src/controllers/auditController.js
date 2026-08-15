const auditService = require('../services/auditService');

class AuditController {
  async list(req, res) {
    const records = await auditService.list();
    res.status(200).json({ success: true, data: records });
  }
}

module.exports = new AuditController();
