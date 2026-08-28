'use strict';

const ApiError = require('../utils/ApiError');
const config = require('../config/env');

/**
 * Global error middleware — the single place where an error becomes an
 * HTTP response. Anything unexpected is logged in full and surfaced to the
 * client as a generic 500 so internals never leak.
 */
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  let error = err;

  // Malformed JSON body → 400 instead of a raw SyntaxError stack.
  if (err instanceof SyntaxError && 'body' in err && err.status === 400) {
    error = new ApiError(400, 'Malformed JSON in request body', {
      code: 'INVALID_JSON',
      details: [{ field: 'body', message: err.message }],
    });
  }

  // Body larger than the configured limit.
  if (err && err.type === 'entity.too.large') {
    error = new ApiError(413, `Request body exceeds the ${config.body.jsonLimit} limit`, {
      code: 'PAYLOAD_TOO_LARGE',
    });
  }

  if (!(error instanceof ApiError)) {
    // Unexpected failure: log everything we have, expose nothing.
    console.error(
      JSON.stringify({
        level: 'error',
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
        message: error && error.message,
        stack: error && error.stack,
        timestamp: new Date().toISOString(),
      })
    );
    error = ApiError.internal();
  } else if (error.statusCode >= 500) {
    console.error(
      JSON.stringify({
        level: 'error',
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
        message: error.message,
        timestamp: new Date().toISOString(),
      })
    );
  } else {
    console.warn(
      JSON.stringify({
        level: 'warn',
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
        status: error.statusCode,
        message: error.message,
        timestamp: new Date().toISOString(),
      })
    );
  }

  const body = {
    success: false,
    error: {
      code: error.code,
      message: error.message,
    },
    requestId: req.id,
    timestamp: new Date().toISOString(),
  };

  if (error.details) body.error.details = error.details;
  if (!config.isProduction && error.statusCode >= 500) body.error.stack = err.stack;

  res.status(error.statusCode).json(body);
};
