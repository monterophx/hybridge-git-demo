'use strict';

const ApiError = require('../utils/ApiError');

/**
 * Catches any request that did not match a route and converts it into a
 * consistent 404 handled by the global error middleware.
 */
module.exports = function notFound(req, res, next) {
  next(
    new ApiError(404, `Route ${req.method} ${req.originalUrl} does not exist on this API`, {
      code: 'ROUTE_NOT_FOUND',
    })
  );
};
