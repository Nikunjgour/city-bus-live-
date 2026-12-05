const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from the repo root first, then allow a
// server-specific .env to take precedence (dotenv never overwrites).
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const parsedPort = Number.parseInt(process.env.PORT, 10);

module.exports = {
  PORT: Number.isFinite(parsedPort) ? parsedPort : 5000,
  MONGO_URI:
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bus_tracker',
};
