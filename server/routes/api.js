const express = require('express');
const mongoose = require('mongoose');
const Route = require('../models/Route');
const Bus = require('../models/Bus');
const { haversineKm } = require('../utils/geo');
const asyncHandler = require('../utils/asyncHandler');

const DEFAULT_SPEED_KMH = 20;
const MIN_MEANINGFUL_SPEED_KMH = 5;

module.exports = function createApiRouter(io) {
  const router = express.Router();

  // GET /api/routes -> all routes with their stops
  router.get(
    '/routes',
    asyncHandler(async (req, res) => {
      const routes = await Route.find().sort({ name: 1 }).lean();
      res.json(routes);
    })
  );

  // GET /api/buses -> all buses (including inactive ones)
  router.get(
    '/buses',
    asyncHandler(async (req, res) => {
      const buses = await Bus.find().sort({ number: 1 }).lean();
      res.json(buses);
    })
  );

  // POST /api/buses/:id/start -> mark a bus as active
  router.post(
    '/buses/:id/start',
    asyncHandler(async (req, res) => {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid bus id' });
      }

      const bus = await Bus.findByIdAndUpdate(
        req.params.id,
        { active: true },
        { new: true }
      );

      if (!bus) {
        return res.status(404).json({ error: 'Bus not found' });
      }

      res.json(bus);
    })
  );

  // POST /api/buses/:id/stop -> mark a bus as inactive and notify clients
  router.post(
    '/buses/:id/stop',
    asyncHandler(async (req, res) => {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid bus id' });
      }

      const bus = await Bus.findByIdAndUpdate(
        req.params.id,
        { active: false },
        { new: true }
      );

      if (!bus) {
        return res.status(404).json({ error: 'Bus not found' });
      }

      io.emit('bus:stopped', { busId: String(bus._id) });
      res.json(bus);
    })
  );

  // GET /api/eta?stopId=<stopId> -> active buses sorted by ETA to that stop
  router.get(
    '/eta',
    asyncHandler(async (req, res) => {
      const { stopId } = req.query;

      if (!stopId || !mongoose.isValidObjectId(stopId)) {
        return res
          .status(400)
          .json({ error: 'A valid stopId query parameter is required' });
      }

      const route = await Route.findOne({ 'stops._id': stopId }).lean();
      const stop = route?.stops.find(
        (candidate) => String(candidate._id) === String(stopId)
      );

      if (!stop) {
        return res.status(404).json({ error: 'Stop not found' });
      }

      const activeBuses = await Bus.find({ active: true }).lean();

      const eta = activeBuses
        .map((bus) => {
          const distanceKm = haversineKm(bus.lat, bus.lng, stop.lat, stop.lng);
          const speedKmh =
            Number(bus.speed) >= MIN_MEANINGFUL_SPEED_KMH
              ? Number(bus.speed)
              : DEFAULT_SPEED_KMH;
          const etaMinutes = Math.ceil((distanceKm / speedKmh) * 60);

          return {
            busId: bus._id,
            number: bus.number,
            etaMinutes,
            distanceKm: Math.round(distanceKm * 100) / 100,
            crowd: bus.crowd,
          };
        })
        .sort(
          (a, b) =>
            a.etaMinutes - b.etaMinutes || a.distanceKm - b.distanceKm
        );

      res.json(eta);
    })
  );

  return router;
};
