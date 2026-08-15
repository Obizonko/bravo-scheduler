const { Schema, model } = require('mongoose');
const { ROLES } = require('../domain/constants');

/**
 * Модель User (колекція users).
 * toJSON.transform мапить Mongo _id на user_id, щоб зовнішній API-контракт
 * (user_id, shift_id, record_id тощо) не залежав від конкретної СУБД.
 *
 * Ролі: звичайна людина (member) НЕ має облікового запису - це просто запис у
 * ростері. Обліковий запис зʼявляється лише разом із роллю lead/super_admin, і
 * зводиться до персонального PIN. pin_hash ніколи не виходить назовні через
 * toJSON - згенерований PIN показується один раз у відповіді на зміну ролі.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    is_driver: { type: Boolean, default: false },
    telegram_id: { type: String, default: '', trim: true },
    role: { type: String, enum: ROLES, default: 'member' },
    pin_hash: { type: String, default: null, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.user_id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.pin_hash;
        return ret;
      },
    },
  }
);

// Пошук за PIN при вході: один індексований запит замість перебору всіх адмінів.
userSchema.index({ pin_hash: 1 });

module.exports = model('User', userSchema);
