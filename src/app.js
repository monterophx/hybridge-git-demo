'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const config = require('./config/env');
const requestId = require('./middleware/requestId');
const requestLogger = require('./middleware/requestLogger');
const rateLimiter = require('./middleware/rateLimiter');
const enforceJsonContentType = require('./middleware/contentType');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const systemRoutes = require('./routes/system.routes');
const apiRoutes = require('./routes');

/**
 * Builds the Express application.
 * Kept separate from `server.js` so the same app can be mounted by a
 * serverless runtime or driven directly by an integration test.
 */
function createApp() {
  const app = express();

  // Behind Vercel / Render / any reverse proxy: trust the first hop so the
  // rate limiter and logs see the real client IP.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // ---- Security & cross-origin -------------------------------------------
  app.use(helmet());
  app.use(
    cors({
      origin: config.cors.origin === '*' ? true : config.cors.origin.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id', 'Location'],
      maxAge: 86400,
    })
  );

  // ---- Observability ------------------------------------------------------
  app.use(requestId);
  app.use(requestLogger());

  // ---- Abuse protection ---------------------------------------------------
  app.use(rateLimiter);

  // ---- Body parsing -------------------------------------------------------
  app.use(enforceJsonContentType);
  app.use(express.json({ limit: config.body.jsonLimit }));

  // ---- Routes -------------------------------------------------------------
  app.use('/', systemRoutes);
  app.use(config.api.prefix, apiRoutes);

  // ---- Fallbacks ----------------------------------------------------------
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
