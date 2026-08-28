'use strict';

const { Router } = require('express');
const controller = require('../controllers/posts.controller');

const router = Router();

router
  .route('/')
  .get(controller.getPosts)
  .post(controller.createPost);

router
  .route('/:id')
  .get(controller.getPostById)
  .patch(controller.updatePost)
  .delete(controller.deletePost);

module.exports = router;
