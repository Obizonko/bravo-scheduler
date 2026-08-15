const authService = require('../services/authService');

class AuthController {
  /**
   * Вхід за PIN. Сесії на сервері немає - клієнт сам тримає PIN у
   * sessionStorage вкладки й шле його в X-Admin-Pin. Тому у відповіді лише те,
   * що потрібно для рендеру бейджа ролі.
   */
  async loginByPin(req, res) {
    const actor = await authService.login(req.body.pin);
    res.status(200).json({ success: true, data: actor });
  }
}

module.exports = new AuthController();
