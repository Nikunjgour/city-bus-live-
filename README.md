# 🚌 Public Bus Live Tracking for Small Cities

A hackathon-ready backend that tracks city buses in real time. Drivers send
their GPS position and crowd level over Socket.io; riders get live bus
positions, ETA to any stop, and crowd information.

Built with **Node.js, Express, Socket.io, MongoDB (Mongoose), dotenv and cors**.
The backend lives in [`/server`](./server); the frontend (built separately into
`/client`) is served automatically in production when `client/dist` exists.

---

## Features

- REST API for routes, buses, start/stop controls, and stop-wise ETAs
- Live bus updates over Socket.io (persisted to MongoDB, broadcast to everyone)
- Haversine-based ETA calculation with a 20 km/h fallback for stopped buses
- Seeded demo: **City Route 1** (8 real Indore stops) and buses **101, 102, 103**
- Simulation script that drives all three buses around the route on a loop
- Serves the production client build with SPA fallback
- Open CORS for API and Socket.io

---

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- A running MongoDB instance (local install or a free MongoDB Atlas cluster)

---

## Setup

From the repository root:

```bash
# 1. Create your environment file
cp .env.example .env        # Windows PowerShell: copy .env.example .env

# 2. Install backend dependencies
cd server
npm install

# 3. Seed the demo route + buses (safe to run repeatedly)
npm run seed

# 4. Start the server
npm run start               # or: npm run dev (nodemon, auto-reload)
```

The API and Socket.io server listen on `http://localhost:5000` by default
(configure with `PORT` in `.env`).

In a **second terminal**, start the built-in simulator:

```bash
cd server
npm run simulate
```

The simulator activates buses 101, 102 and 103 through the REST API, then moves
them smoothly along City Route 1 every 3 seconds. It also changes each bus's
crowd level at random every ~15–25 seconds and keeps speeds between 20 and
30 km/h.

---

## Environment variables

| Variable    | Default                                     | Description                         |
| ----------- | ------------------------------------------- | ----------------------------------- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/bus_tracker`     | MongoDB connection string           |
| `PORT`      | `5000`                                      | HTTP + Socket.io port               |

For MongoDB Atlas use a URI such as:

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/bus_tracker?retryWrites=true&w=majority
```

---

## REST API

Base URL: `http://localhost:5000`

| Method | Endpoint                 | Description                                           |
| ------ | ------------------------ | ----------------------------------------------------- |
| GET    | `/api/routes`            | All routes, including nested stops (`_id`, name, lat, lng) |
| GET    | `/api/buses`             | All buses, including their `active` flag              |
| POST   | `/api/buses/:id/start`   | Set `active: true`, returns the updated bus           |
| POST   | `/api/buses/:id/stop`    | Set `active: false`, returns the bus, emits `bus:stopped` |
| GET    | `/api/eta?stopId=<id>`   | Active buses sorted by ETA to that stop               |

### ETA response

```json
[
  {
    "busId": "65f1c2...",
    "number": "101",
    "etaMinutes": 4,
    "distanceKm": 1.42,
    "crowd": "low"
  }
]
```

ETA uses the Haversine distance from the bus to the stop divided by its speed.
If a bus reports a speed below 5 km/h, `20 km/h` is used. `etaMinutes` is
rounded up.

`GET /api/health` is also available for uptime/DB checks.

---

## Socket.io events

### Client → server

| Event             | Payload                          | Effect                                                  |
| ----------------- | -------------------------------- | ------------------------------------------------------- |
| `driver:location` | `{ busId, lat, lng, speed }`     | Persists coordinates/speed and broadcasts `bus:update`  |
| `driver:crowd`    | `{ busId, crowd }`               | Persists `low` / `medium` / `full` and broadcasts `bus:update` |

### Server → clients

| Event         | Payload                                      |
| ------------- | -------------------------------------------- |
| `bus:update`  | The full updated Bus object                  |
| `bus:stopped` | `{ busId }` (emitted by `POST /api/buses/:id/stop`) |

Connect from a browser:

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');
socket.on('bus:update', (bus) => console.log('Bus moved:', bus));

// Driver-side example
socket.emit('driver:location', {
  busId: '<mongo-bus-id>',
  lat: 22.7196,
  lng: 75.8577,
  speed: 24,
});
socket.emit('driver:crowd', { busId: '<mongo-bus-id>', crowd: 'medium' });
```

---

## Scripts (run inside `/server`)

| Command          | Description                                      |
| ---------------- | ------------------------------------------------ |
| `npm run start`  | Start the production server                      |
| `npm run dev`    | Start with nodemon auto-reload                   |
| `npm run seed`   | Clear and re-seed 1 route + 3 buses              |
| `npm run simulate` | Activate buses and simulate live movement      |

---

## Production: serving the client

Build the frontend into `client/dist` (for example `npm run build` in
`/client`). On the next server start, the backend automatically:

1. Serves static files from `client/dist`
2. Falls back to `client/dist/index.html` for any non-`/api` route (SPA routing)

No extra configuration is needed.

---

## Project structure

```
.
├── .env.example          # Environment variable template
├── .gitignore
├── README.md
└── server/
    ├── config/
    │   ├── db.js         # Mongoose connection
    │   └── env.js        # dotenv + defaults (root .env supported)
    ├── models/
    │   ├── Bus.js
    │   └── Route.js
    ├── routes/
    │   └── api.js        # REST API router
    ├── utils/
    │   ├── asyncHandler.js
    │   └── geo.js        # Haversine + interpolation
    ├── package.json
    ├── seed.js
    ├── simulate.js
    ├── server.js         # Express + Socket.io entry point
    └── socket.js         # Driver event handlers
```

---

## Quick smoke test

```bash
curl http://localhost:5000/api/routes
curl http://localhost:5000/api/buses
curl "http://localhost:5000/api/eta?stopId=<stop-id-from-routes>"
```

With `npm run simulate` running, poll the ETA endpoint and watch buses move
without refreshing — Socket.io clients receive `bus:update` every 3 seconds.
