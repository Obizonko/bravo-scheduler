const { Schema, model, Types } = require('mongoose');

/**
 * Модель AuditLog (колекція audit_logs) - журнал дій адмінів.
 *
 * actor_name зберігається копією, а не через ref на User: журнал має лишатися
 * читабельним і після того, як людину прибрали з ростеру. Те саме стосується
 * summary - це вже готовий людський опис на момент дії, а не обчислюваний зараз.
 */
const auditLogSchema = new Schema(
  {
    action: { type: String, required: true },
    actor_id: { type: Types.ObjectId, ref: 'User', default: null },
    actor_name: { type: String, required: true },
    summary: { type: String, required: true, default: '' },
  },
  {
    timestamps: true,
    collection: 'audit_logs',
    toJSON: {
      transform: (_doc, ret) => {
        ret.record_id = ret._id.toString();
        ret.actor_id = ret.actor_id ? ret.actor_id.toString() : null;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Журнал завжди читається "найновіші зверху".
auditLogSchema.index({ createdAt: -1 });

module.exports = model('AuditLog', auditLogSchema);
