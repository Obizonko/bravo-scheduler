const { Schema, model, Types } = require('mongoose');

/**
 * Модель ActivityAssignment (колекція activity_assignments) -
 * участь людини в активності майстер-плану. Окрема сутність, а не масив
 * усередині MasterPlan: участь перемикається по одній людині з двох різних
 * місць (модалка людини і вкладка «Люди» в модалці активності), і точковий
 * insert/delete не конфліктує сам із собою, на відміну від перезапису масиву.
 */
const activityAssignmentSchema = new Schema(
  {
    user_id: { type: Types.ObjectId, ref: 'User', required: true },
    master_plan_id: { type: Types.ObjectId, ref: 'MasterPlan', required: true },
  },
  {
    timestamps: true,
    collection: 'activity_assignments',
    toJSON: {
      transform: (_doc, ret) => {
        ret.assignment_id = ret._id.toString();
        ret.user_id = ret.user_id ? ret.user_id.toString() : ret.user_id;
        ret.master_plan_id = ret.master_plan_id
          ? ret.master_plan_id.toString()
          : ret.master_plan_id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Одна людина - одна участь в активності; повторний POST не створює дубль.
activityAssignmentSchema.index({ user_id: 1, master_plan_id: 1 }, { unique: true });
activityAssignmentSchema.index({ master_plan_id: 1 });

module.exports = model('ActivityAssignment', activityAssignmentSchema);
