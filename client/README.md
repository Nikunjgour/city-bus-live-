# CityBus Live — Frontend (`/client`)

Mobile-first React + Vite frontend for **Public Bus Live Tracking for Small Cities**.

## Prerequisites

- Node.js 18+
- Backend running on `http://localhost:5000` (see root `README.md` and `/server`)

## Run Steps

```bash
cd client

# 1. Install dependencies
npm install

# 2. Start Vite dev server (proxies /api and /socket.io -> http://localhost:5000)
npm run dev

# 3. Build for production (outputs client/dist, served automatically by /server)
npm run build
```

## Pages

- `/` — **Passenger Map**: Full-screen OpenStreetMap view with route polyline, stop markers, live crowd-colored bus markers, and a bottom sheet showing nearest bus ETA and other active buses.
- `/driver` — **Driver Console**: Bus selector, Start/Stop Trip controls, live GPS broadcasting every 5 seconds (`driver:location`), and Khali / Medium / Full crowd buttons (`driver:crowd`).
