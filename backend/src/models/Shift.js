const { Schema, model } = require('mongoose');
const { SERVICE_TYPES } = require('../domain/constants');

/**
 * Модель Shift (колекція shifts) - довідник змін (таймслотів).
 *
 * lane - номер слот-колонки в тижневому календарі (0-based). Це свідомий вибір
 * адміна, куди він поклав зміну, тому зберігається, а не обчислюється при
 * рендері: інакше кожне перезавантаження перепаковувало б колонки за часом.
 *
 * min_people/max_people мають дефолти, бо календар створює слот одним кліком і
 * шле лише max_people (див. createShift у frontend/js/weekCalendar.js).
 */
const shiftSchema = new Schema(
  {
    date: { type: String, required: true },
    time_start: { type: String, required: true },
    time_end: { type: String, required: true },
    workload: { type: String, default: '' },
    service_type: { type: String, enum: SERVICE_TYPES, required: true },
    min_people: { type: Number, default: 0, min: 0 },
    max_people: { type: Number, default: 1, min: 0 },
    lane: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.shift_id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Тижневий календар завжди тягне зміни діапазоном дат у межах однієї служби.
shiftSchema.index({ date: 1, service_type: 1 });

module.exports = model('Shift', shiftSchema);
module.exports.SERVICE_TYPES = SERVICE_TYPES;
