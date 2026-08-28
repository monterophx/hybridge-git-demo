'use strict';

const { db } = require('../data/store');
const ApiError = require('../utils/ApiError');
const authorsService = require('./authors.service');

/**
 * Business rules for the Posts resource.
 * Every post belongs to exactly one author through `authorId`.
 */

/**
 * @param {object} filters
 * @param {number|string} [filters.authorId]
 * @param {string} [filters.tag]
 * @param {string} [filters.published] "true" | "false"
 * @param {string} [filters.search]
 */
const list = ({ authorId, tag, published, search } = {}) => {
  let posts = db.posts.find();

  if (authorId !== undefined) {
    if (!/^\d+$/.test(String(authorId))) {
      throw ApiError.badRequest('Query parameter "authorId" must be a positive integer');
    }
    posts = posts.filter((post) => post.authorId === Number(authorId));
  }

  if (published !== undefined) {
    const normalized = String(published).toLowerCase();
    if (!['true', 'false'].includes(normalized)) {
      throw ApiError.badRequest('Query parameter "published" must be "true" or "false"');
    }
    posts = posts.filter((post) => post.published === (normalized === 'true'));
  }

  if (tag) {
    const needle = String(tag).toLowerCase();
    posts = posts.filter((post) => (post.tags || []).includes(needle));
  }

  if (search) {
    const needle = String(search).toLowerCase();
    posts = posts.filter(
      (post) =>
        post.title.toLowerCase().includes(needle) ||
        post.content.toLowerCase().includes(needle)
    );
  }

  return posts
    .slice()
    .sort((a, b) => a.id - b.id)
    .map(withAuthor);
};

/** @throws {ApiError} 404 */
const getById = (id) => {
  const post = db.posts.findById(id);
  if (!post) {
    throw ApiError.notFound(`Post with id ${id} was not found`);
  }
  return withAuthor(post);
};

/** @throws {ApiError} 400 when authorId does not exist */
const create = (payload) => {
  authorsService.assertExists(payload.authorId);

  return withAuthor(
    db.posts.insert({
      title: payload.title,
      content: payload.content,
      authorId: payload.authorId,
      tags: payload.tags ?? [],
      published: payload.published ?? false,
    })
  );
};

/** @throws {ApiError} 404 | 400 */
const update = (id, patch) => {
  const post = db.posts.findById(id);
  if (!post) {
    throw ApiError.notFound(`Post with id ${id} was not found`);
  }
  if (patch.authorId !== undefined) {
    authorsService.assertExists(patch.authorId);
  }
  return withAuthor(db.posts.update(post.id, patch));
};

/** @throws {ApiError} 404 */
const remove = (id) => {
  const post = db.posts.findById(id);
  if (!post) {
    throw ApiError.notFound(`Post with id ${id} was not found`);
  }
  db.posts.remove(post.id);
  return { id: post.id };
};

/** Embeds a lightweight author projection so clients avoid an extra round-trip. */
function withAuthor(post) {
  const author = db.authors.findById(post.authorId);
  return {
    ...post,
    author: author ? { id: author.id, name: author.name, email: author.email } : null,
  };
}

module.exports = { list, getById, create, update, remove };
