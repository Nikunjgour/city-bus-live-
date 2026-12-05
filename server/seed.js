const mongoose = require('mongoose');
const { MONGO_URI } = require('./config/env');
const connectDB = require('./config/db');
const Route = require('./models/Route');
const Bus = require('./models/Bus');

const STOPS = [
  { name: 'Rajwada Palace', lat: 22.7196, lng: 75.8577 },
  { name: 'Regal Square', lat: 22.717, lng: 75.8653 },
  { name: 'Indore Railway Station', lat: 22.7168, lng: 75.8683 },
  { name: 'Nehru Stadium', lat: 22.7148, lng: 75.8838 },
  { name: 'Palasia Square', lat: 22.7241, lng: 75.8835 },
  { name: 'Chappan Dukan', lat: 22.7249, lng: 75.8895 },
  { name: 'Vijay Nagar Square', lat: 22.7533, lng: 75.8937 },
  { name: 'Bhawarkuan Square', lat: 22.693, lng: 75.866 },
];

const BUSES = [
  { number: '101', stopIndex: 0, crowd: 'low' },
  { number: '102', stopIndex: 3, crowd: 'medium' },
  { number: '103', stopIndex: 6, crowd: 'low' },
];

async function seed() {
  await connectDB(MONGO_URI);

  // Idempotent: wipe existing data before re-seeding.
  await Bus.deleteMany({});
  await Route.deleteMany({});

  const route = await Route.create({
    name: 'City Route 1',
    stops: STOPS,
  });

  const buses = await Bus.create(
    BUSES.map(({ number, stopIndex, crowd }) => {
      const stop = STOPS[stopIndex];
      return {
        number,
        routeId: route._id,
        lat: stop.lat,
        lng: stop.lng,
        crowd,
        speed: 0,
        active: false,
      };
    })
  );

  console.log(`[seed] route "${route.name}" created with ${route.stops.length} stops`);
  console.log(
    `[seed] buses created: ${buses.map((bus) => bus.number).join(', ')}`
  );
  console.log('[seed] done (existing routes/buses were cleared)');
}

seed()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('[seed] failed:', error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
