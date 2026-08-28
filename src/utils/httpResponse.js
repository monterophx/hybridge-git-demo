'use strict';

/**
 * Uniform response envelope so every consumer can rely on the same shape.
 * Success: { success: true, data, meta? }
 * Error:   { success: false, error: { code, message, details? } }
 */

const ok = (res, data, meta) => {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(200).json(body);
};

const created = (res, data) => res.status(201).json({ success: true, data });

const noContent = (res) => res.status(204).send();

const collection = (res, items, extraMeta = {}) =>
  ok(res, items, { count: items.length, ...extraMeta });

module.exports = { ok, created, noContent, collection };
