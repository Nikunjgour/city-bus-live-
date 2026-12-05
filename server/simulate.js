const { io } = require('socket.io-client');
const { PORT } = require('./config/env');
const { haversineKm, interpolate } = require('./utils/geo');

const BASE_URL = (
  process.env.SIMULATE_URL || `http://localhost:${PORT}`
).replace(/\/+$/, '');
const TICK_MS = 3000;
const MIN_SPEED = 20;
const MAX_SPEED = 30;
const CROWD_LEVELS = ['low', 'medium', 'full'];

async function api(pathname, method = 'GET') {
  const response = await fetch(`${BASE_URL}${pathname}`, { method });
  const text = await response.text();

  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  if (!response.ok) {
    const detail =
      body && typeof body === 'object' && body.error
        ? body.error
        : text || response.statusText;
    throw new Error(`${method} ${pathname} failed (${response.status}): ${detail}`);
  }

  return body;
}

function buildSegments(stops) {
  return stops.map((stop, index) => {
    const next = stops[(index + 1) % stops.length];
    return {
      from: stop,
      to: next,
      lengthKm: haversineKm(stop.lat, stop.lng, next.lat, next.lng),
    };
  });
}

function pointAtDistance(segments, totalKm, distanceKm) {
  let remaining = ((distanceKm % totalKm) + totalKm) % totalKm;

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const isLast = index === segments.length - 1;

    if (remaining <= segment.lengthKm || isLast) {
      const ratio =
        segment.lengthKm === 0
          ? 0
          : Math.min(Math.max(remaining / segment.lengthKm, 0), 1);
      return interpolate(
        segment.from.lat,
        segment.from.lng,
        segment.to.lat,
        segment.to.lng,
        ratio
      );
    }

    remaining -= segment.lengthKm;
  }

  const first = segments[0].from;
  return { lat: first.lat, lng: first.lng };
}

function randomSpeed() {
  return MIN_SPEED + Math.random() * (MAX_SPEED - MIN_SPEED);
}

function driftSpeed(currentSpeed) {
  const next = currentSpeed + (Math.random() - 0.5) * 3;
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, next));
}

function randomCrowd() {
  return CROWD_LEVELS[Math.floor(Math.random() * CROWD_LEVELS.length)];
}

async function main() {
  console.log(`[simulate] server: ${BASE_URL}`);

  const routes = await api('/api/routes');
  if (!Array.isArray(routes) || routes.length === 0) {
    throw new Error('No routes found. Run "npm run seed" first.');
  }

  const route = routes[0];
  const stops = route.stops || [];
  if (stops.length < 2) {
    throw new Error(`Route "${route.name}" needs at least 2 stops.`);
  }

  const allBuses = await api('/api/buses');
  let buses = allBuses.filter(
    (bus) => String(bus.routeId) === String(route._id)
  );
  if (buses.length === 0) {
    buses = allBuses;
  }
  if (buses.length === 0) {
    throw new Error('No buses found. Run "npm run seed" first.');
  }

  // Activate every simulated bus through the public REST API.
  for (const bus of buses) {
    await api(`/api/buses/${bus._id}/start`, 'POST');
  }
  console.log(
    `[simulate] activated buses: ${buses.map((bus) => bus.number).join(', ')}`
  );

  const segments = buildSegments(stops);
  const totalKm = segments.reduce(
    (sum, segment) => sum + segment.lengthKm,
    0
  );
  if (totalKm <= 0) {
    throw new Error('Route has zero length; check stop coordinates.');
  }

  const states = buses.map((bus, index) => ({
    ...bus,
    distanceKm: (totalKm * index) / buses.length,
    speed: randomSpeed(),
    crowd: randomCrowd(),
    crowdTimer: null,
  }));

  const socket = io(BASE_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
  });

  socket.on('connect', () => {
    console.log(`[simulate] socket connected (${socket.id})`);
    for (const bus of states) {
      socket.emit('driver:crowd', { busId: bus._id, crowd: bus.crowd });
    }
  });

  socket.on('connect_error', (error) => {
    console.error(`[simulate] socket error: ${error.message}`);
  });

  function scheduleCrowd(bus) {
    const delay = 15000 + Math.random() * 10000;
    bus.crowdTimer = setTimeout(() => {
      bus.crowd = randomCrowd();
      socket.emit('driver:crowd', { busId: bus._id, crowd: bus.crowd });
      console.log(`[simulate] bus ${bus.number} crowd -> ${bus.crowd}`);
      scheduleCrowd(bus);
    }, delay);
  }

  let tickCount = 0;
  function tick() {
    tickCount += 1;
    const hours = TICK_MS / 3600000;

    for (const bus of states) {
      bus.speed = driftSpeed(bus.speed);
      bus.distanceKm = (bus.distanceKm + bus.speed * hours) % totalKm;

      const point = pointAtDistance(segments, totalKm, bus.distanceKm);
      socket.emit('driver:location', {
        busId: bus._id,
        lat: Number(point.lat.toFixed(6)),
        lng: Number(point.lng.toFixed(6)),
        speed: Number(bus.speed.toFixed(1)),
      });
    }

    if (tickCount % 10 === 0) {
      const summary = states
        .map((bus) => `${bus.number}@${bus.speed.toFixed(0)}km/h`)
        .join(', ');
      console.log(`[simulate] tick ${tickCount}: ${summary}`);
    }
  }

  for (const bus of states) {
    scheduleCrowd(bus);
  }

  tick();
  const interval = setInterval(tick, TICK_MS);
  console.log(
    `[simulate] moving ${states.length} bus(es) along "${route.name}" every ${TICK_MS / 1000}s`
  );

  function shutdown() {
    console.log('\n[simulate] stopping...');
    clearInterval(interval);
    for (const bus of states) {
      if (bus.crowdTimer) clearTimeout(bus.crowdTimer);
    }
    socket.disconnect();
    process.exit(0);
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('[simulate] failed:', error.message);
  process.exit(1);
});
