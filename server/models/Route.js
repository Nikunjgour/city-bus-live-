const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: true }
);

const routeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    stops: {
      type: [stopSchema],
      validate: {
        validator: (stops) => Array.isArray(stops) && stops.length > 0,
        message: 'A route must have at least one stop',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Route', routeSchema);
