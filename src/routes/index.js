'use strict';

const { Router } = require('express');
const authorsRoutes = require('./authors.routes');
const postsRoutes = require('./posts.routes');
const config = require('../config/env');

const router = Router();

/** GET /api → resource index */
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      version: config.api.version,
      resources: ['authors', 'posts'],
      links: {
        authors: `${config.api.prefix}/authors`,
        posts: `${config.api.prefix}/posts`,
      },
    },
  });
});

router.use('/authors', authorsRoutes);
router.use('/posts', postsRoutes);

module.exports = router;
