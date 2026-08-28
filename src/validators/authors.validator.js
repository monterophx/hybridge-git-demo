'use strict';

const { Validator } = require('./validation.utils');

const FIELDS = ['name', 'email', 'bio'];

/** POST /api/authors — name and email are mandatory. */
const validateCreateAuthor = (payload) =>
  new Validator(payload)
    .allowOnly(FIELDS)
    .string('name', { required: true, min: 2, max: 120 })
    .email('email', { required: true })
    .string('bio', { min: 0, max: 500 })
    .validate('Invalid author payload');

/** PATCH /api/authors/:id — partial update, at least one field required. */
const validateUpdateAuthor = (payload) =>
  new Validator(payload, { partial: true })
    .allowOnly(FIELDS)
    .requireAtLeastOne(FIELDS)
    .string('name', { min: 2, max: 120 })
    .email('email')
    .string('bio', { min: 0, max: 500 })
    .validate('Invalid author payload');

module.exports = { validateCreateAuthor, validateUpdateAuthor, AUTHOR_FIELDS: FIELDS };
