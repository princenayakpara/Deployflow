require('dotenv').config();
const http = require('http');
const app = require('./app');
const { initWebSocket } = require('./config/websocket');
const connectDB = require('./config/db');
const { getTransporter } = require('./config/nodemailer');

const PORT = process.env.PORT || 5000;

// ── Initialize Services ───────────────────────────────────
connectDB();
getTransporter();

// ── HTTP Server ────────────────────────────────────────────
const server = http.createServer(app);

// ── Attach WebSocket to same HTTP server ──────────────────
initWebSocket(server);

server.listen(PORT, () => {
  console.log(`\n🚀 DeployFlow server running on port ${PORT}`);
  console.log(`   Mode     : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   REST API : http://localhost:${PORT}/api`);
  console.log(`   WebSocket: ws://localhost:${PORT}`);
  console.log(`   Auth     : http://localhost:${PORT}/auth/google\n`);
});

// ── Graceful shutdown ─────────────────────────────────────
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Closing server...');
  server.close(() => process.exit(0));
});
