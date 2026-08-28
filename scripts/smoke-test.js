#!/usr/bin/env node
'use strict';

/**
 * End-to-end smoke test — runs real HTTP requests against a running API.
 *
 *   node scripts/smoke-test.js                       # http://127.0.0.1:3000
 *   node scripts/smoke-test.js https://my-api.app    # production
 *
 * Exits with code 1 if any assertion fails, so it can gate a deploy in CI.
 */

const BASE = (process.argv[2] || process.env.API_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

let passed = 0;
let failed = 0;
const failures = [];

const c = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
};

async function request(method, path, body) {
  const options = { method, headers: { Accept: 'application/json' } };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON body */
  }
  return { status: res.status, json, text, headers: res.headers };
}

function check(label, condition, extra = '') {
  if (condition) {
    passed += 1;
    console.log(`  ${c.green('PASS')}  ${label}`);
  } else {
    failed += 1;
    failures.push(label);
    console.log(`  ${c.red('FAIL')}  ${label} ${c.dim(extra)}`);
  }
}

function section(title) {
  console.log(`\n${c.bold(c.cyan(title))}`);
}

(async () => {
  console.log(c.bold(`\nHybridge Blog API — smoke test`));
  console.log(c.dim(`Target: ${BASE}\n${'-'.repeat(60)}`));

  // ---------------------------------------------------------------- system
  section('1. System endpoints');

  let r = await request('GET', '/');
  check('GET /  → 200', r.status === 200, `got ${r.status}`);
  check('GET /  → returns API metadata', r.json?.data?.name === 'Hybridge Blog API');

  r = await request('GET', '/health');
  check('GET /health  → 200', r.status === 200, `got ${r.status}`);
  check('GET /health  → status "ok"', r.json?.data?.status === 'ok');

  // -------------------------------------------------------------- read-only
  section('2. Collections');

  r = await request('GET', '/api/authors');
  check('GET /api/authors  → 200', r.status === 200, `got ${r.status}`);
  check('GET /api/authors  → non-empty array', Array.isArray(r.json?.data) && r.json.data.length > 0);

  r = await request('GET', '/api/posts');
  check('GET /api/posts  → 200', r.status === 200, `got ${r.status}`);
  check('GET /api/posts  → non-empty array', Array.isArray(r.json?.data) && r.json.data.length > 0);
  check(
    'GET /api/posts  → each post carries authorId',
    (r.json?.data || []).every((p) => typeof p.authorId === 'number')
  );

  // ------------------------------------------------------------- CRUD cycle
  section('3. CRUD lifecycle');

  const stamp = Date.now();
  const authorPayload = {
    name: 'QA Automation Author',
    email: `qa.${stamp}@hybridge.education`,
    bio: 'Created by the automated smoke test.',
  };

  // 1. create author
  r = await request('POST', '/api/authors', authorPayload);
  check('POST /api/authors  → 201', r.status === 201, `got ${r.status} ${r.text.slice(0, 200)}`);
  const authorId = r.json?.data?.id;
  check('POST /api/authors  → returns generated id', Number.isInteger(authorId));

  if (!Number.isInteger(authorId)) {
    console.log(c.red('\nAborting: author creation failed, CRUD chain cannot continue.\n'));
    process.exit(1);
  }

  // 2. read author
  r = await request('GET', `/api/authors/${authorId}`);
  check(`GET /api/authors/${authorId}  → 200`, r.status === 200, `got ${r.status}`);
  check('GET author  → email matches', r.json?.data?.email === authorPayload.email);

  // 3. update author
  r = await request('PATCH', `/api/authors/${authorId}`, { bio: 'Updated by smoke test.' });
  check(`PATCH /api/authors/${authorId}  → 200`, r.status === 200, `got ${r.status}`);
  check('PATCH author  → bio persisted', r.json?.data?.bio === 'Updated by smoke test.');

  // 4. create post linked to the author
  r = await request('POST', '/api/posts', {
    title: 'Post created by the smoke test',
    content: 'Verifying the author ↔ post relationship end to end in production.',
    authorId,
    tags: ['qa', 'ci'],
    published: true,
  });
  check('POST /api/posts  → 201', r.status === 201, `got ${r.status} ${r.text.slice(0, 200)}`);
  const postId = r.json?.data?.id;
  check('POST /api/posts  → linked to author', r.json?.data?.authorId === authorId);

  // 5. read post
  r = await request('GET', `/api/posts/${postId}`);
  check(`GET /api/posts/${postId}  → 200`, r.status === 200, `got ${r.status}`);
  check('GET post  → embeds author projection', r.json?.data?.author?.id === authorId);

  // 6. update post
  r = await request('PATCH', `/api/posts/${postId}`, { title: 'Smoke test post (updated)' });
  check(`PATCH /api/posts/${postId}  → 200`, r.status === 200, `got ${r.status}`);
  check('PATCH post  → title persisted', r.json?.data?.title === 'Smoke test post (updated)');

  // 7. delete post
  r = await request('DELETE', `/api/posts/${postId}`);
  check(`DELETE /api/posts/${postId}  → 204`, r.status === 204, `got ${r.status}`);

  r = await request('GET', `/api/posts/${postId}`);
  check('GET deleted post  → 404', r.status === 404, `got ${r.status}`);

  // 8. delete author
  r = await request('DELETE', `/api/authors/${authorId}`);
  check(`DELETE /api/authors/${authorId}  → 204`, r.status === 204, `got ${r.status}`);

  r = await request('GET', `/api/authors/${authorId}`);
  check('GET deleted author  → 404', r.status === 404, `got ${r.status}`);

  // ---------------------------------------------------------- error handling
  section('4. Validation & error handling');

  r = await request('GET', '/api/posts/999999');
  check('GET /api/posts/999999  → 404', r.status === 404, `got ${r.status}`);
  check('404 body  → success:false', r.json?.success === false);

  r = await request('GET', '/api/authors/999999');
  check('GET /api/authors/999999  → 404', r.status === 404, `got ${r.status}`);

  r = await request('GET', '/api/posts/abc');
  check('GET /api/posts/abc  → 400 (invalid id)', r.status === 400, `got ${r.status}`);

  r = await request('POST', '/api/authors', { name: 'No Email' });
  check('POST author without email  → 400', r.status === 400, `got ${r.status}`);
  check('400 body  → field details', Array.isArray(r.json?.error?.details));

  r = await request('POST', '/api/authors', { name: 'X', email: 'not-an-email' });
  check('POST author with invalid email  → 400', r.status === 400, `got ${r.status}`);

  r = await request('POST', '/api/posts', {
    title: 'Orphan post',
    content: 'This post references an author that does not exist at all.',
    authorId: 999999,
  });
  check('POST post with unknown authorId  → 400', r.status === 400, `got ${r.status}`);

  r = await request('POST', '/api/authors', '{"name": "broken", ');
  check('POST malformed JSON  → 400', r.status === 400, `got ${r.status}`);
  check('malformed JSON  → INVALID_JSON code', r.json?.error?.code === 'INVALID_JSON');

  r = await request('PATCH', `/api/authors/1`, {});
  check('PATCH with empty body  → 400', r.status === 400, `got ${r.status}`);

  r = await request('DELETE', '/api/posts/999999');
  check('DELETE /api/posts/999999  → 404', r.status === 404, `got ${r.status}`);

  r = await request('GET', '/this-route-does-not-exist');
  check('GET unknown route  → 404', r.status === 404, `got ${r.status}`);

  // ------------------------------------------------------------- extras
  section('5. Security headers & filters');

  r = await request('GET', '/api/authors');
  check(
    'Response  → helmet security headers present',
    Boolean(r.headers.get('x-content-type-options')),
    'x-content-type-options missing'
  );
  check('Response  → X-Request-Id echoed', Boolean(r.headers.get('x-request-id')));

  r = await request('GET', '/api/posts?published=true');
  check(
    'GET /api/posts?published=true  → only published',
    r.status === 200 && (r.json?.data || []).every((p) => p.published === true)
  );

  r = await request('GET', '/api/posts?authorId=1');
  check(
    'GET /api/posts?authorId=1  → filtered by author',
    r.status === 200 && (r.json?.data || []).every((p) => p.authorId === 1)
  );

  // ------------------------------------------------------------------ report
  console.log(`\n${'-'.repeat(60)}`);
  console.log(
    `${c.bold('Result:')} ${c.green(`${passed} passed`)}, ${
      failed ? c.red(`${failed} failed`) : `${failed} failed`
    }`
  );
  if (failed) {
    console.log(c.red('\nFailed checks:'));
    failures.forEach((f) => console.log(`  - ${f}`));
  }
  console.log('');
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(c.red(`\nSmoke test crashed: ${error.message}\n`));
  process.exit(1);
});
