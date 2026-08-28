'use strict';

const ApiError = require('../utils/ApiError');

const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH'];

/**
 * Rejects write requests that do not declare `Content-Type: application/json`,
 * which is the only representation this API accepts.
 */
module.exports = function enforceJsonContentType(req, res, next) {
  if (!METHODS_WITH_BODY.includes(req.method)) return next();

  // A body-less POST/PATCH is caught later by the validators.
  const contentType = req.headers['content-type'];
  if (!contentType) {
    return next(
      new ApiError(400, 'Missing Content-Type header. Expected "application/json".', {
        code: 'UNSUPPORTED_CONTENT_TYPE',
      })
    );
  }

  if (!contentType.toLowerCase().includes('application/json')) {
    return next(
      new ApiError(415, `Unsupported Content-Type "${contentType}". Expected "application/json".`, {
        code: 'UNSUPPORTED_MEDIA_TYPE',
      })
    );
  }

  return next();
};
