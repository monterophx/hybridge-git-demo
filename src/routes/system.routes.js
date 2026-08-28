'use strict';

const { Router } = require('express');
const controller = require('../controllers/system.controller');

const router = Router();

router.get('/', controller.root);
router.get('/health', controller.health);
// Common alias used by container orchestrators and uptime probes.
router.get('/healthz', controller.health);

module.exports = router;
