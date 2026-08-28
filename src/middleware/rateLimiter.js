'use strict';

const rateLimit = require('express-rate-limit');
const config = require('../config/env');

/**
 * Global rate limiter. Health probes are exempt so uptime monitoring
 * can never be throttled out of service.
 */
const rateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path === '/healthz',
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: `Rate limit exceeded. Max ${config.rateLimit.max} requests per ${
          config.rateLimit.windowMs / 60000
        } minutes.`,
      },
      requestId: req.id,
    });
  },
});

module.exports = rateLimiter;
