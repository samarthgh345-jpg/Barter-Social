const http = require('http');
const { Server } = require('socket.io');

const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');
const setupSocketIO = require('./sockets/socketHandler');

const startServer = async () => {
  if (!env.jwtSecret) {
    console.error('FATAL: JWT_SECRET environment variable is missing.');
    process.exit(1);
  }

  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  setupSocketIO(io);
  app.set('io', io);

  server.listen(env.port, () => {
    console.log(`Barter Social API running on port ${env.port} (${env.nodeEnv})`);
    console.log(`Allowed CORS origins: ${env.clientUrls.join(', ')}`);
  });

  const gracefulShutdown = async (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
