'use strict';

const morgan = require('morgan');
const config = require('../config/env');

morgan.token('id', (req) => req.id || '-');

const FORMAT =
  ':id :method :url :status :res[content-length] - :response-time ms';

/**
 * HTTP access logging. Disabled entirely with LOG_FORMAT=off,
 * and health probes are skipped to keep production logs signal-rich.
 */
const requestLogger = () => {
  if (config.logging.format === 'off') {
    return (req, res, next) => next();
  }

  const format = config.isProduction ? FORMAT : 'dev';

  return morgan(format, {
    skip: (req) => req.path === '/health' || req.path === '/healthz',
  });
};

module.exports = requestLogger;
