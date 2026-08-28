'use strict';

/**
 * Centralised runtime configuration.
 * Every value is overridable through environment variables so the same
 * artifact can run locally, in CI and in production without code changes.
 */

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const config = {
  env: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 3000),
  host: process.env.HOST || '0.0.0.0',

  api: {
    name: 'Hybridge Blog API',
    version: '1.0.0',
    prefix: '/api',
  },

  cors: {
    // Comma-separated whitelist. "*" (default) allows any origin.
    origin: process.env.CORS_ORIGIN || '*',
  },

  rateLimit: {
    windowMs: toInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000), // 15 min
    max: toInt(process.env.RATE_LIMIT_MAX, 300),
  },

  logging: {
    // "combined" in production, "dev" locally, "off" to disable.
    format: process.env.LOG_FORMAT || (process.env.NODE_ENV === 'production' ? 'combined' : 'dev'),
  },

  body: {
    jsonLimit: process.env.JSON_BODY_LIMIT || '100kb',
  },
};

config.isProduction = config.env === 'production';

module.exports = config;
