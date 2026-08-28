'use strict';

const { Router } = require('express');
const controller = require('../controllers/authors.controller');

const router = Router();

router
  .route('/')
  .get(controller.getAuthors)
  .post(controller.createAuthor);

router
  .route('/:id')
  .get(controller.getAuthorById)
  .patch(controller.updateAuthor)
  .delete(controller.deleteAuthor);

module.exports = router;
