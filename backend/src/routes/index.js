const express = require('express');
const userRoutes = require('./userRoutes');
const shiftRoutes = require('./shiftRoutes');
const scheduleRoutes = require('./scheduleRoutes');
const masterPlanRoutes = require('./masterPlanRoutes');
const peopleRoutes = require('./peopleRoutes');
const activityAssignmentRoutes = require('./activityAssignmentRoutes');
const authRoutes = require('./authRoutes');
const statusRoutes = require('./statusRoutes');
const auditRoutes = require('./auditRoutes');
const { attachActor } = require('../middlewares/adminAuth');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'OK', timestamp: new Date().toISOString() });
});

// Розбір X-Admin-Pin для всіх ресурсів нижче. Не блокує анонімів - обмежують
// requireLead/requireSuperAdmin на конкретних роутах.
router.use(attachActor);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/people', peopleRoutes);
router.use('/shifts', shiftRoutes);
router.use('/schedule', scheduleRoutes);
router.use('/master-plan', masterPlanRoutes);
router.use('/activity-assignments', activityAssignmentRoutes);
router.use('/status', statusRoutes);
router.use('/audit-log', auditRoutes);

module.exports = router;
