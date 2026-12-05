const mongoose = require('mongoose');
const Bus = require('./models/Bus');

const CROWD_LEVELS = ['low', 'medium', 'full'];

/**
 * Real-time driver event handlers.
 *
 * Driver clients emit location/crowd updates; the server persists them to
 * MongoDB and broadcasts the full updated bus to every connected client.
 */
module.exports = function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`[socket] client connected: ${socket.id}`);

    socket.on('driver:location', async (payload = {}) => {
      try {
        const { busId, lat, lng, speed } = payload;

        if (!mongoose.isValidObjectId(busId)) return;

        const latNumber = Number(lat);
        const lngNumber = Number(lng);
        if (
          !Number.isFinite(latNumber) ||
          !Number.isFinite(lngNumber) ||
          latNumber < -90 ||
          latNumber > 90 ||
          lngNumber < -180 ||
          lngNumber > 180
        ) {
          return;
        }

        const update = { lat: latNumber, lng: lngNumber };
        const speedNumber = Number(speed);
        if (Number.isFinite(speedNumber) && speedNumber >= 0) {
          update.speed = speedNumber;
        }

        const bus = await Bus.findByIdAndUpdate(busId, update, {
          new: true,
          runValidators: true,
        });

        if (bus) {
          io.emit('bus:update', bus.toObject());
        }
      } catch (error) {
        console.error('[socket] driver:location failed:', error.message);
      }
    });

    socket.on('driver:crowd', async (payload = {}) => {
      try {
        const { busId, crowd } = payload;

        if (!mongoose.isValidObjectId(busId)) return;
        if (!CROWD_LEVELS.includes(crowd)) return;

        const bus = await Bus.findByIdAndUpdate(
          busId,
          { crowd },
          { new: true, runValidators: true }
        );

        if (bus) {
          io.emit('bus:update', bus.toObject());
        }
      } catch (error) {
        console.error('[socket] driver:crowd failed:', error.message);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[socket] client disconnected: ${socket.id} (${reason})`);
    });
  });
};
