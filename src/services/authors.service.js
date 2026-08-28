'use strict';

const { db } = require('../data/store');
const ApiError = require('../utils/ApiError');

/**
 * Business rules for the Authors resource.
 * Controllers never touch the datastore directly.
 */

/** @returns {Array<object>} */
const list = ({ search } = {}) => {
  let authors = db.authors.find();

  if (search) {
    const needle = String(search).toLowerCase();
    authors = authors.filter(
      (author) =>
        author.name.toLowerCase().includes(needle) ||
        author.email.toLowerCase().includes(needle)
    );
  }

  return authors
    .slice()
    .sort((a, b) => a.id - b.id)
    .map(withPostCount);
};

/** @throws {ApiError} 404 */
const getById = (id) => {
  const author = db.authors.findById(id);
  if (!author) {
    throw ApiError.notFound(`Author with id ${id} was not found`);
  }
  return withPostCount(author);
};

/** @throws {ApiError} 409 when the email is already registered */
const create = (payload) => {
  assertEmailIsFree(payload.email);
  return withPostCount(
    db.authors.insert({
      name: payload.name,
      email: payload.email,
      bio: payload.bio ?? '',
    })
  );
};

/** @throws {ApiError} 404 | 409 */
const update = (id, patch) => {
  const author = db.authors.findById(id);
  if (!author) {
    throw ApiError.notFound(`Author with id ${id} was not found`);
  }
  if (patch.email) {
    assertEmailIsFree(patch.email, author.id);
  }
  return withPostCount(db.authors.update(author.id, patch));
};

/**
 * Deletes an author. Referential integrity is enforced: an author that still
 * owns posts cannot be removed unless `cascade` is requested explicitly.
 * @throws {ApiError} 404 | 409
 */
const remove = (id, { cascade = false } = {}) => {
  const author = db.authors.findById(id);
  if (!author) {
    throw ApiError.notFound(`Author with id ${id} was not found`);
  }

  const ownedPosts = db.posts.find((post) => post.authorId === author.id);

  if (ownedPosts.length > 0 && !cascade) {
    throw ApiError.conflict(
      `Author ${author.id} still has ${ownedPosts.length} post(s). ` +
        'Delete them first or repeat the request with ?cascade=true'
    );
  }

  ownedPosts.forEach((post) => db.posts.remove(post.id));
  db.authors.remove(author.id);

  return { id: author.id, deletedPosts: ownedPosts.length };
};

/** Used by the posts service to validate the authorId relationship. */
const assertExists = (authorId) => {
  const author = db.authors.findById(authorId);
  if (!author) {
    throw ApiError.badRequest(`authorId ${authorId} does not reference an existing author`, [
      { field: 'authorId', message: 'Must reference an existing author' },
    ]);
  }
  return author;
};

function assertEmailIsFree(email, ignoreId = null) {
  const clash = db.authors.find(
    (author) => author.email === email && author.id !== ignoreId
  );
  if (clash.length > 0) {
    throw ApiError.conflict(`The email "${email}" is already registered by author ${clash[0].id}`);
  }
}

function withPostCount(author) {
  return {
    ...author,
    postCount: db.posts.find((post) => post.authorId === author.id).length,
  };
}

module.exports = { list, getById, create, update, remove, assertExists };
