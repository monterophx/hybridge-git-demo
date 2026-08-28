'use strict';

const postsService = require('../services/posts.service');
const { validateCreatePost, validateUpdatePost } = require('../validators/posts.validator');
const { parseId } = require('../validators/validation.utils');
const { ok, created, noContent, collection } = require('../utils/httpResponse');
const asyncHandler = require('../utils/asyncHandler');

/** GET /api/posts → 200 | 400 */
const getPosts = asyncHandler(async (req, res) => {
  const { authorId, tag, published, search } = req.query;
  const posts = postsService.list({ authorId, tag, published, search });
  return collection(res, posts, { filters: { authorId, tag, published, search } });
});

/** GET /api/posts/:id → 200 | 400 | 404 */
const getPostById = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'post');
  return ok(res, postsService.getById(id));
});

/** POST /api/posts → 201 | 400 */
const createPost = asyncHandler(async (req, res) => {
  const payload = validateCreatePost(req.body);
  const post = postsService.create(payload);
  res.location(`${req.baseUrl}/${post.id}`);
  return created(res, post);
});

/** PATCH /api/posts/:id → 200 | 400 | 404 */
const updatePost = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'post');
  const patch = validateUpdatePost(req.body);
  return ok(res, postsService.update(id, patch));
});

/** DELETE /api/posts/:id → 204 | 400 | 404 */
const deletePost = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'post');
  postsService.remove(id);
  return noContent(res);
});

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
};
