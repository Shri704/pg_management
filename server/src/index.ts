import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const server = app.listen(env.PORT, () => {
  logger.info(`🚀 PG Management Server running on http://localhost:${env.PORT}`);
  logger.info(`📡 Environment: ${env.NODE_ENV}`);
  logger.info(`🔗 API v1 Base URL: http://localhost:${env.PORT}/api/v1`);
  logger.info(`🏥 Health Check: http://localhost:${env.PORT}/health`);
});

// Prevent 502 Bad Gateway errors on Render load balancer
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

// Crash-proof global error handlers so transient async/network failures never crash the server
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection (recovered):', reason);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception (recovered):', err);
});

// Graceful shutdown
const handleShutdown = (signal: string) => {
  logger.info(`${signal} signal received. Closing HTTP server gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
