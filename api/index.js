'use strict';

/**
 * Serverless entry point (Vercel).
 * The Express application is a plain (req, res) handler, so it can be exported
 * directly as a Node.js serverless function. `src/server.js` remains the entry
 * point for any container / VM based platform (Render, Railway, Fly, Docker).
 */

const createApp = require('../src/app');

module.exports = createApp();
