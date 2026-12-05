const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const { PORT, MONGO_URI } = require('./config/env');
const connectDB = require('./config/db');
const createApiRouter = require('./routes/api');
const registerSocketHandlers = require('./socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Open CORS for the API as well as Socket.io.
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api', createApiRouter(io));

// Unknown API routes should always be JSON, never the SPA shell.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// In production, serve the built client if it exists.
const clientDist = path.resolve(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log(`[static] serving client build from ${clientDist}`);
}

// Central error handler.
app.use((error, req, res, next) => {
  console.error('[api] error:', error);
  res
    .status(error.status || 500)
    .json({ error: error.message || 'Internal server error' });
});

async function start() {
  await connectDB(MONGO_URI);
  registerSocketHandlers(io);

  server.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
    console.log('[server] socket.io ready (CORS: all origins)');
  });
}

async function shutdown(signal) {
  console.log(`\n[server] ${signal} received, shutting down...`);
  io.close();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((error) => {
  console.error('[server] failed to start:', error.message);
  process.exit(1);
});
