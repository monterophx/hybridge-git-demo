'use strict';

const config = require('../config/env');
const { db } = require('../data/store');

const startedAt = new Date();

/** GET / → API discovery document (200) */
const root = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      name: config.api.name,
      version: config.api.version,
      description:
        'Production-ready REST API for Hybridge Blog. Modular Node.js + Express architecture.',
      status: 'operational',
      documentation: 'https://github.com/monterophx/hybridge-git-demo#readme',
      endpoints: {
        health: 'GET /health',
        authors: {
          list: 'GET /api/authors',
          detail: 'GET /api/authors/:id',
          create: 'POST /api/authors',
          update: 'PATCH /api/authors/:id',
          delete: 'DELETE /api/authors/:id',
        },
        posts: {
          list: 'GET /api/posts',
          detail: 'GET /api/posts/:id',
          create: 'POST /api/posts',
          update: 'PATCH /api/posts/:id',
          delete: 'DELETE /api/posts/:id',
        },
      },
      timestamp: new Date().toISOString(),
    },
  });
};

/** GET /health → liveness + readiness probe (200) */
const health = (req, res) => {
  const memory = process.memoryUsage();

  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: config.api.name,
      version: config.api.version,
      environment: config.env,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      startedAt: startedAt.toISOString(),
      timestamp: new Date().toISOString(),
      node: process.version,
      datastore: {
        type: 'in-memory',
        authors: db.authors.count(),
        posts: db.posts.count(),
      },
      memory: {
        rssMb: Number((memory.rss / 1024 / 1024).toFixed(2)),
        heapUsedMb: Number((memory.heapUsed / 1024 / 1024).toFixed(2)),
      },
    },
  });
};

module.exports = { root, health };
