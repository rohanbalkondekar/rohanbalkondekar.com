import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cookie, lifetime, ownerKey, sameOrigin, session, setOwner, signedIn } from '../live-log/auth.mjs';
import { renderPage } from '../live-log/render.mjs';

const ORIGIN = 'https://rohanbalkondekar.com';
const SESSION_URL = `${ORIGIN}/live-log/session`;
const TEST_TOKEN = 'test-live-log-write-token-0123456789abcdef';
const sha256 = value => createHash('sha256').update(value).digest('hex');

function withEnvToken(token, fn) {
  const previous = process.env.LIVE_LOG_WRITE_TOKEN;
  if (token === undefined) delete process.env.LIVE_LOG_WRITE_TOKEN;
  else process.env.LIVE_LOG_WRITE_TOKEN = token;
  return Promise.resolve().then(fn).finally(() => {
    if (previous === undefined) delete process.env.LIVE_LOG_WRITE_TOKEN;
    else process.env.LIVE_LOG_WRITE_TOKEN = previous;
  });
}

function cookieFrom(response) {
  const header = response.headers.get('set-cookie') ?? '';
  const match = header.match(/^__Host-log-session=([a-f0-9]{64}); /);
  assert.ok(match, 'expected session cookie');
  assert.match(header, /Path=\//);
  assert.match(header, /HttpOnly/);
  assert.match(header, /Secure/);
  assert.match(header, /SameSite=Lax/);
  assert.match(header, new RegExp(`Max-Age=${lifetime}\\b`));
  return match[1];
}

function loginRequest(body, headers = {}) {
  return new Request(SESSION_URL, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('email login UI renders accessible sign-in dialog and leaks no secrets', async () => {
  await withEnvToken(TEST_TOKEN, () => {
    const loggedOut = renderPage([{ id: '1', createdAt: '2026-12-10T10:00:00Z', updatedAt: '2026-12-10T10:00:00Z', body: 'Hello' }]);
    assert.match(loggedOut, /<button id="write"[^>]*>Sign in<\/button>/);
    assert.match(loggedOut, /<dialog id="login"[^>]*><form method="post" action="\/live-log\/session" id="credentials">/);
    assert.match(loggedOut, /<input type="email" id="email" name="email" autocomplete="username"/);
    assert.match(loggedOut, /<input type="password" id="password" name="password" autocomplete="current-password"/);
    assert.match(loggedOut, /<p id="notice" role="alert"><\/p>/);

    const loggedIn = renderPage([], { owner: true, log: 'night' });
    assert.match(loggedIn, /<button id="write"[^>]*>Sign out<\/button>/);
    assert.match(loggedIn, /api='\/night-log\/api'/);

    for (const html of [loggedOut, loggedIn]) {
      assert.doesNotMatch(html, new RegExp(TEST_TOKEN));
      assert.doesNotMatch(html, /localStorage\.setItem\((?!'theme')/);
      assert.doesNotMatch(html, /id="key"|__Host-log-session|log_owner|scrypt/);
    }
  });
});

test('sameOrigin and ownerKey enforce strict origin and Bearer token checks', async () => {
  assert.equal(sameOrigin(new Request(SESSION_URL, { headers: { origin: ORIGIN } })), true);
  for (const origin of [undefined, 'https://evil.example', 'http://rohanbalkondekar.com', `${ORIGIN}:8443`, 'https://sub.rohanbalkondekar.com']) {
    const headers = origin ? { origin } : {};
    assert.equal(sameOrigin(new Request(SESSION_URL, { headers })), false);
  }

  await withEnvToken(TEST_TOKEN, () => {
    assert.equal(ownerKey(new Request(SESSION_URL)), false);
    assert.equal(ownerKey(new Request(SESSION_URL, { headers: { authorization: `Basic ${TEST_TOKEN}` } })), false);
    assert.equal(ownerKey(new Request(SESSION_URL, { headers: { authorization: 'Bearer short-token' } })), false);
    assert.equal(ownerKey(new Request(SESSION_URL, { headers: { authorization: `Bearer ${'x'.repeat(40)}` } })), false);
    assert.equal(ownerKey(new Request(SESSION_URL, { headers: { authorization: `Bearer ${TEST_TOKEN}` } })), true);
    assert.equal(ownerKey(new Request(SESSION_URL, { headers: { authorization: `bearer ${TEST_TOKEN}` } })), true);
  });
});

test('session endpoint rejects cross-origin and malformed requests before touching the database', async () => {
  const untouched = () => { throw new Error('database should not be called'); };

  await withEnvToken(TEST_TOKEN, async () => {
    for (const headers of [{}, { origin: 'https://evil.example' }, { origin: 'https://evil.example', authorization: `Bearer ${TEST_TOKEN}` }]) {
      const post = await session(new Request(SESSION_URL, { method: 'POST', headers }), untouched);
      assert.equal(post.status, 403);
      assert.equal(post.headers.get('cache-control'), 'no-store');
      assert.equal(post.headers.get('set-cookie'), null);

      const del = await session(new Request(SESSION_URL, { method: 'DELETE', headers }), untouched);
      assert.equal(del.status, 403);
      assert.equal(del.headers.get('set-cookie'), null);
    }
  });

  const stale = new Request(SESSION_URL, { method: 'POST', headers: { origin: ORIGIN, authorization: 'Bearer stale' } });
  assert.equal((await session(stale, untouched)).status, 401);
  const badRequests = [
    new Request(SESSION_URL, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'text/plain' }, body: '{}' }),
    loginRequest('{not-json'),
    loginRequest({ email: 123, password: 'correct-horse-battery' }),
    loginRequest({ email: `${'a'.repeat(315)}@x.test`, password: 'correct-horse-battery' }),
    loginRequest({ email: 'owner@example.test', password: 'p'.repeat(257) }),
  ];
  for (const request of badRequests) {
    const res = await session(request, () => untouched);
    assert.equal(res.status, 400);
    assert.equal(res.headers.get('set-cookie'), null);
  }

  for (const header of [undefined, 'other=123', `${cookie}=not-hex`, `${cookie}=${'a'.repeat(63)}`]) {
    const req = new Request(`${ORIGIN}/live-log`, { headers: header ? { cookie: header } : {} });
    assert.equal(await signedIn(req, untouched), false);
  }

  await assert.rejects(setOwner(untouched, 'not-an-email', 'long-enough-password'), /10–256/);
  await assert.rejects(setOwner(untouched, 'owner@example.test', 'short'), /10–256/);
  await assert.rejects(setOwner(untouched, 'owner@example.test', 'x'.repeat(257)), /10–256/);
});

const testDbUrl = process.env.LOG_TEST_DATABASE_URL;
test('disposable Postgres round-trip: owner setup, login, lockout, expiry, logout, and rotation', {
  skip: !testDbUrl && 'LOG_TEST_DATABASE_URL not set',
}, async () => {
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(testDbUrl);
  // This test rotates the owner. Refuse to run on a provisioned journal.
  const [existing] = await sql`SELECT to_regclass('log_owner') AS owner`;
  if (existing.owner) {
    const [owner] = await sql`SELECT email FROM log_owner`;
    assert.ok(!owner || owner.email === 'journal-test@example.invalid', 'Use a dedicated empty test database');
  }
  const db = () => sql;
  const email = 'journal-test@example.invalid';
  const password = 'disposable-test-password-1';
  const rotated = 'disposable-test-password-2';

  await setOwner(sql, ` ${email.toUpperCase()} `, password);
  const [storedOwner] = await sql`SELECT email, salt, verifier FROM log_owner`;
  assert.equal(storedOwner.email, email);
  assert.notEqual(storedOwner.verifier, password);
  assert.equal(storedOwner.salt.length, 32);
  assert.equal(storedOwner.verifier.length, 64);

  const ok = await session(loginRequest({ email, password }, { 'x-vercel-forwarded-for': '198.51.100.1' }), db);
  assert.equal(ok.status, 204);
  const token = cookieFrom(ok);
  const sessionRows = await sql`SELECT digest FROM log_sessions`;
  assert.deepEqual(sessionRows.map(r => r.digest), [sha256(token)]);
  assert.equal(await signedIn(new Request(`${ORIGIN}/live-log`, { headers: { cookie: `${cookie}=${token}` } }), db), true);

  assert.equal((await session(new Request(SESSION_URL, {
    method: 'DELETE',
    headers: { origin: 'https://evil.example', cookie: `${cookie}=${token}` },
  }), db)).status, 403);
  assert.equal(await signedIn(new Request(`${ORIGIN}/live-log`, { headers: { cookie: `${cookie}=${token}` } }), db), true);

  for (let i = 0; i < 6; i++) {
    assert.equal((await session(loginRequest({ email, password: 'bad-password-000' }, { 'x-vercel-forwarded-for': '198.51.100.2' }), db)).status, 401);
  }
  assert.equal((await session(loginRequest({ email, password }, { 'x-vercel-forwarded-for': '198.51.100.2' }), db)).status, 429);

  const logout = await session(new Request(SESSION_URL, {
    method: 'DELETE',
    headers: { origin: ORIGIN, cookie: `${cookie}=${token}` },
  }), db);
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get('set-cookie') ?? '', /^__Host-log-session=;.*Max-Age=0/);
  assert.equal(await signedIn(new Request(`${ORIGIN}/live-log`, { headers: { cookie: `${cookie}=${token}` } }), db), false);

  let keyToken;
  await withEnvToken(TEST_TOKEN, async () => {
    const exchanged = await session(new Request(SESSION_URL, {
      method: 'POST',
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_TOKEN}` },
    }), db);
    assert.equal(exchanged.status, 204);
    keyToken = cookieFrom(exchanged);
  });
  await sql`UPDATE log_sessions SET expires = now() - interval '1 second' WHERE digest = ${sha256(keyToken)}`;
  assert.equal(await signedIn(new Request(`${ORIGIN}/live-log`, { headers: { cookie: `${cookie}=${keyToken}` } }), db), false);

  const beforeRotate = cookieFrom(await session(loginRequest({ email, password }, { 'x-vercel-forwarded-for': '198.51.100.3' }), db));
  await setOwner(sql, email, rotated);
  assert.equal(await signedIn(new Request(`${ORIGIN}/live-log`, { headers: { cookie: `${cookie}=${beforeRotate}` } }), db), false);
  assert.equal((await session(loginRequest({ email, password }, { 'x-vercel-forwarded-for': '198.51.100.3' }), db)).status, 401);
  assert.equal((await session(loginRequest({ email, password: rotated }, { 'x-vercel-forwarded-for': '198.51.100.3' }), db)).status, 204);
});
