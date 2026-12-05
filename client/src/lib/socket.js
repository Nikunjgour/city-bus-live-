import { io } from 'socket.io-client';

// Relative connection (no URL) so Vite dev proxy and production Express both work.
export const socket = io({
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
