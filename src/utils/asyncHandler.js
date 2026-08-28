'use strict';

/**
 * Wraps an async route handler so rejected promises reach the
 * global error middleware instead of crashing the process.
 * @param {Function} fn
 * @returns {Function} express handler
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
