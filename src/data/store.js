'use strict';

/**
 * In-memory datastore.
 *
 * Deliberately isolated behind a tiny collection API (`find`, `findById`,
 * `insert`, `update`, `remove`) so the persistence layer can be swapped for
 * PostgreSQL / Supabase without touching services, controllers or routes:
 * only this file changes.
 *
 * Chosen for this deliverable because it demonstrates the full CRUD surface
 * with zero external credentials and zero deployment risk.
 */

const seed = require('./seed');

class Collection {
  constructor(name) {
    this.name = name;
    this.items = new Map();
    this.sequence = 0;
  }

  nextId() {
    this.sequence += 1;
    return this.sequence;
  }

  find(predicate) {
    const all = Array.from(this.items.values());
    return predicate ? all.filter(predicate) : all;
  }

  findById(id) {
    return this.items.get(Number(id)) || null;
  }

  exists(id) {
    return this.items.has(Number(id));
  }

  insert(payload) {
    const now = new Date().toISOString();
    const record = {
      id: this.nextId(),
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(record.id, record);
    return record;
  }

  update(id, patch) {
    const current = this.findById(id);
    if (!current) return null;
    const updated = {
      ...current,
      ...patch,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.items.set(updated.id, updated);
    return updated;
  }

  remove(id) {
    const numericId = Number(id);
    const record = this.items.get(numericId);
    if (!record) return null;
    this.items.delete(numericId);
    return record;
  }

  count() {
    return this.items.size;
  }
}

const db = {
  authors: new Collection('authors'),
  posts: new Collection('posts'),
};

/** Loads the deterministic seed data into the collections. */
function bootstrap() {
  const authorIds = seed.authors.map((author) => db.authors.insert({ ...author }).id);

  seed.posts.forEach(({ authorIndex, ...post }) => {
    db.posts.insert({ ...post, authorId: authorIds[authorIndex] });
  });

  return db;
}

/** Restores the datastore to its seeded state (used by tests). */
function reset() {
  db.authors = new Collection('authors');
  db.posts = new Collection('posts');
  bootstrap();
  return db;
}

bootstrap();

module.exports = { db, reset, Collection };
