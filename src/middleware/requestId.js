'use strict';

const { randomUUID } = require('crypto');

/**
 * Attaches a correlation id to every request and echoes it back in the
 * `X-Request-Id` header so a log line can be tied to a specific client call.
 */
module.exports = function requestId(req, res, next) {
  const incoming = req.headers['x-request-id'];
  req.id = typeof incoming === 'string' && incoming.length <= 100 ? incoming : randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};
