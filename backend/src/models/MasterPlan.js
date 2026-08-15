const { Schema, model } = require('mongoose');
const { WORKLOAD_LEVELS, ACTIVITY_COLORS } = require('../domain/constants');

/**
 * Модель MasterPlan (колекція master_plans) - загальна програма табору.
 *
 * is_daily - активність, що повторюється щодня; для неї date не має сенсу й
 * лишається порожнім. Саме тому date не required: одна з двох форм завжди
 * порожня (див. activityOccursOn у domain/time.js).
 *
 * workload задає рекомендовану кількість людей у цей проміжок і саме звідси
 * підсвічуються зайві слот-колонки на Складі.
 */
const masterPlanSchema = new Schema(
  {
    name_of_activity: { type: String, required: true, trim: true, minlength: 2, maxlength: 300 },
    date: { type: String, default: '' },
    time_start: { type: String, required: true },
    time_end: { type: String, required: true },
    workload: { type: String, enum: WORKLOAD_LEVELS, default: 'normal' },
    is_daily: { type: Boolean, default: false },
    color: { type: String, enum: ACTIVITY_COLORS, default: 'blue' },
  },
  {
    timestamps: true,
    collection: 'master_plans',
    toJSON: {
      transform: (_doc, ret) => {
        ret.record_id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = model('MasterPlan', masterPlanSchema);
