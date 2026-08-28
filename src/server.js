'use strict';

const createApp = require('./app');
const config = require('./config/env');

const app = createApp();

const server = app.listen(config.port, config.host, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      message: `${config.api.name} v${config.api.version} listening`,
      host: config.host,
      port: config.port,
      environment: config.env,
      timestamp: new Date().toISOString(),
    })
  );
});

/** Graceful shutdown so in-flight requests finish before the process exits. */
const shutdown = (signal) => () => {
  console.log(
    JSON.stringify({
      level: 'info',
      message: `Received ${signal}, shutting down gracefully`,
      timestamp: new Date().toISOString(),
    })
  );

  server.close(() => process.exit(0));

  // Hard stop if connections refuse to drain.
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on('SIGTERM', shutdown('SIGTERM'));
process.on('SIGINT', shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error(
    JSON.stringify({
      level: 'error',
      message: 'Unhandled promise rejection',
      reason: reason instanceof Error ? reason.stack : String(reason),
      timestamp: new Date().toISOString(),
    })
  );
});

process.on('uncaughtException', (error) => {
  console.error(
    JSON.stringify({
      level: 'error',
      message: 'Uncaught exception',
      reason: error.stack,
      timestamp: new Date().toISOString(),
    })
  );
  server.close(() => process.exit(1));
});

module.exports = server;
