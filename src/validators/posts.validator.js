'use strict';

const { Validator } = require('./validation.utils');

const FIELDS = ['title', 'content', 'authorId', 'tags', 'published'];

/** POST /api/posts — title, content and a valid authorId are mandatory. */
const validateCreatePost = (payload) =>
  new Validator(payload)
    .allowOnly(FIELDS)
    .string('title', { required: true, min: 3, max: 200 })
    .string('content', { required: true, min: 10, max: 10000 })
    .integer('authorId', { required: true, min: 1 })
    .stringArray('tags', { maxItems: 10, defaultValue: [] })
    .boolean('published', { defaultValue: false })
    .validate('Invalid post payload');

/** PATCH /api/posts/:id — partial update, at least one field required. */
const validateUpdatePost = (payload) =>
  new Validator(payload, { partial: true })
    .allowOnly(FIELDS)
    .requireAtLeastOne(FIELDS)
    .string('title', { min: 3, max: 200 })
    .string('content', { min: 10, max: 10000 })
    .integer('authorId', { min: 1 })
    .stringArray('tags', { maxItems: 10 })
    .boolean('published')
    .validate('Invalid post payload');

module.exports = { validateCreatePost, validateUpdatePost, POST_FIELDS: FIELDS };
