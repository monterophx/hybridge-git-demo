'use strict';

const authorsService = require('../services/authors.service');
const { validateCreateAuthor, validateUpdateAuthor } = require('../validators/authors.validator');
const { parseId } = require('../validators/validation.utils');
const { ok, created, noContent, collection } = require('../utils/httpResponse');
const asyncHandler = require('../utils/asyncHandler');

/** GET /api/authors → 200 */
const getAuthors = asyncHandler(async (req, res) => {
  const authors = authorsService.list({ search: req.query.search });
  return collection(res, authors);
});

/** GET /api/authors/:id → 200 | 400 | 404 */
const getAuthorById = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'author');
  return ok(res, authorsService.getById(id));
});

/** POST /api/authors → 201 | 400 | 409 */
const createAuthor = asyncHandler(async (req, res) => {
  const payload = validateCreateAuthor(req.body);
  const author = authorsService.create(payload);
  res.location(`${req.baseUrl}/${author.id}`);
  return created(res, author);
});

/** PATCH /api/authors/:id → 200 | 400 | 404 | 409 */
const updateAuthor = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'author');
  const patch = validateUpdateAuthor(req.body);
  return ok(res, authorsService.update(id, patch));
});

/** DELETE /api/authors/:id → 204 | 400 | 404 | 409 */
const deleteAuthor = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'author');
  const cascade = String(req.query.cascade || '').toLowerCase() === 'true';
  authorsService.remove(id, { cascade });
  return noContent(res);
});

module.exports = {
  getAuthors,
  getAuthorById,
  createAuthor,
  updateAuthor,
  deleteAuthor,
};
