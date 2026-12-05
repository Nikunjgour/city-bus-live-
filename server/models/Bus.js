const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true, trim: true },
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
      index: true,
    },
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
    crowd: {
      type: String,
      enum: ['low', 'medium', 'full'],
      default: 'low',
    },
    speed: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bus', busSchema);
