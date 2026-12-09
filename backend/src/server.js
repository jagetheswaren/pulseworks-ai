const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const http = require('http');
const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');
const { initSocketServer } = require('./sockets/socketServer');
const logger = require('./utils/logger');

const startServer = async () => {
  if (!env.jwtSecret) {
    logger.error('JWT_SECRET is missing. Set JWT_SECRET in backend/.env before starting the server.');
    process.exit(1);
  }

  if (
    env.nodeEnv === 'production' &&
    (!(process.env.MONGO_URI || process.env.MONGODB_URI) || env.mongoUri.includes('127.0.0.1'))
  ) {
    logger.error('MONGO_URI is missing or points to localhost in production. Configure a MongoDB Atlas URI.');
    process.exit(1);
  }

  await connectDB();

  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    logger.info(`PulseWorks AI backend listening on port ${env.port} (${env.nodeEnv})`, {
      action: 'server_start',
    });
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`, { action: 'server_shutdown' });
    httpServer.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((err) => {
  logger.error('Failed to start server', { message: err.message, stack: err.stack });
  process.exit(1);
});
