'use strict';

const ApiError = require('../utils/ApiError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Small, dependency-free validation helper.
 * Accumulates every problem so the client gets one actionable 400 instead of
 * discovering issues one field at a time.
 */
class Validator {
  constructor(payload, { partial = false } = {}) {
    this.payload = isPlainObject(payload) ? payload : {};
    this.partial = partial;
    this.errors = [];
    this.result = {};

    if (!isPlainObject(payload)) {
      this.errors.push({
        field: 'body',
        message: 'Request body must be a JSON object',
      });
    }
  }

  has(field) {
    return Object.prototype.hasOwnProperty.call(this.payload, field);
  }

  fail(field, message) {
    this.errors.push({ field, message });
    return this;
  }

  /**
   * @param {string} field
   * @param {object} rules { required, min, max }
   */
  string(field, { required = false, min = 1, max = 5000 } = {}) {
    if (!this.has(field)) {
      if (required && !this.partial) this.fail(field, `"${field}" is required`);
      return this;
    }

    const value = this.payload[field];
    if (typeof value !== 'string') return this.fail(field, `"${field}" must be a string`);

    const trimmed = value.trim();
    if (trimmed.length < min) {
      return this.fail(field, `"${field}" must contain at least ${min} character(s)`);
    }
    if (trimmed.length > max) {
      return this.fail(field, `"${field}" must contain at most ${max} characters`);
    }

    this.result[field] = trimmed;
    return this;
  }

  email(field, { required = false } = {}) {
    if (!this.has(field)) {
      if (required && !this.partial) this.fail(field, `"${field}" is required`);
      return this;
    }

    const value = this.payload[field];
    if (typeof value !== 'string') return this.fail(field, `"${field}" must be a string`);

    const normalized = value.trim().toLowerCase();
    if (!EMAIL_RE.test(normalized)) {
      return this.fail(field, `"${field}" must be a valid email address`);
    }

    this.result[field] = normalized;
    return this;
  }

  integer(field, { required = false, min = Number.MIN_SAFE_INTEGER } = {}) {
    if (!this.has(field)) {
      if (required && !this.partial) this.fail(field, `"${field}" is required`);
      return this;
    }

    const value = this.payload[field];
    const parsed = typeof value === 'number' ? value : Number(value);
    if (!Number.isInteger(parsed)) {
      return this.fail(field, `"${field}" must be an integer`);
    }
    if (parsed < min) {
      return this.fail(field, `"${field}" must be greater than or equal to ${min}`);
    }

    this.result[field] = parsed;
    return this;
  }

  boolean(field, { required = false, defaultValue } = {}) {
    if (!this.has(field)) {
      if (required && !this.partial) this.fail(field, `"${field}" is required`);
      else if (defaultValue !== undefined && !this.partial) this.result[field] = defaultValue;
      return this;
    }

    const value = this.payload[field];
    if (typeof value !== 'boolean') return this.fail(field, `"${field}" must be a boolean`);

    this.result[field] = value;
    return this;
  }

  stringArray(field, { required = false, maxItems = 10, defaultValue } = {}) {
    if (!this.has(field)) {
      if (required && !this.partial) this.fail(field, `"${field}" is required`);
      else if (defaultValue !== undefined && !this.partial) this.result[field] = defaultValue;
      return this;
    }

    const value = this.payload[field];
    if (!Array.isArray(value)) return this.fail(field, `"${field}" must be an array of strings`);
    if (value.length > maxItems) {
      return this.fail(field, `"${field}" accepts at most ${maxItems} items`);
    }
    if (!value.every((item) => typeof item === 'string' && item.trim().length > 0)) {
      return this.fail(field, `"${field}" must contain only non-empty strings`);
    }

    this.result[field] = value.map((item) => item.trim().toLowerCase());
    return this;
  }

  /** Rejects unknown keys so typos never fail silently. */
  allowOnly(fields) {
    const unknown = Object.keys(this.payload).filter((key) => !fields.includes(key));
    if (unknown.length > 0) {
      this.fail('body', `Unknown field(s): ${unknown.join(', ')}. Allowed: ${fields.join(', ')}`);
    }
    return this;
  }

  /** PATCH must actually change something. */
  requireAtLeastOne(fields) {
    const provided = fields.filter((field) => this.has(field));
    if (provided.length === 0) {
      this.fail('body', `Provide at least one field to update: ${fields.join(', ')}`);
    }
    return this;
  }

  /**
   * @returns {object} the sanitised payload
   * @throws {ApiError} 400 with the full list of validation details
   */
  validate(message = 'Validation failed') {
    if (this.errors.length > 0) {
      throw ApiError.badRequest(message, this.errors);
    }
    return this.result;
  }
}

/**
 * Validates a `:id` path parameter. Rejects `abc`, `-1`, `1.5`, `0`.
 * @returns {number}
 */
const parseId = (rawId, resource = 'resource') => {
  const value = String(rawId).trim();
  if (!/^\d+$/.test(value)) {
    throw ApiError.badRequest(
      `Invalid ${resource} id: "${rawId}". It must be a positive integer.`,
      [{ field: 'id', message: 'Must be a positive integer' }]
    );
  }
  const parsed = Number.parseInt(value, 10);
  if (parsed < 1 || !Number.isSafeInteger(parsed)) {
    throw ApiError.badRequest(
      `Invalid ${resource} id: "${rawId}". It must be a positive integer.`,
      [{ field: 'id', message: 'Must be a positive integer' }]
    );
  }
  return parsed;
};

module.exports = { Validator, parseId, isPlainObject, EMAIL_RE };
