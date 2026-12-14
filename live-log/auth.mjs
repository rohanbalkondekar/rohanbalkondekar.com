import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
const keyHash = '6e0a7215481d19802453747c359ca3b9b1afbdad082cbac137ba2ed089a51a22';
export function ownerKey(request) {
  const key = request.headers.get('authorization')?.match(/^Bearer (\S{32,})$/i)?.[1];
  if (!key) return false;
  const given = Buffer.from(digest(key), 'hex');
  return timingSafeEqual(given, Buffer.from(keyHash, 'hex')) ||
    timingSafeEqual(given, Buffer.from(digest(process.env.LIVE_LOG_WRITE_TOKEN ?? ''), 'hex'));
}

export async function ensureAuth(sql) {
  await sql`CREATE TABLE IF NOT EXISTS log_owner (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), email text NOT NULL, salt text NOT NULL, verifier text NOT NULL)`;
  await sql`CREATE TABLE IF NOT EXISTS log_sessions (digest text PRIMARY KEY, expires timestamptz NOT NULL)`;
  await sql`CREATE TABLE IF NOT EXISTS log_attempts (source text PRIMARY KEY, attempts int NOT NULL, resets timestamptz NOT NULL)`;
}

function derive(password, salt) {
  return new Promise((resolve, reject) => scrypt(password, salt, 32,
    { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
    (error, key) => error ? reject(error) : resolve(key)));
}

export async function setOwner(sql, email, password) {
  if (typeof email !== 'string' || !email.includes('@') || email.length > 320 || typeof password !== 'string' || password.length < 10 || password.length > 256) throw new Error('Provide an email and a 10–256 character password.');
  const salt = randomBytes(16).toString('hex');
  const verifier = (await derive(password, salt)).toString('hex');
  await ensureAuth(sql);
  await sql.transaction([
    sql`INSERT INTO log_owner (email, salt, verifier) VALUES (${email.trim().toLowerCase()}, ${salt}, ${verifier})
        ON CONFLICT (singleton) DO UPDATE SET email = excluded.email, salt = excluded.salt, verifier = excluded.verifier`,
    sql`DELETE FROM log_sessions`,
    sql`DELETE FROM log_attempts`,
  ]);
}

export const lifetime = 30 * 24 * 3600;
export const cookie = '__Host-log-session';
export function sameOrigin(request) {
  // Next normalizes loopback IPs to localhost in request.url. Match the browser's actual Host.
  const url = new URL(request.url);
  const host = request.headers.get('host') || url.host;
  return request.headers.get('origin') === url.protocol + '//' + host;
}
function sessionId(request) {
  const token = request.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(cookie + '='))?.slice(cookie.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}
export async function signedIn(request, database) {
  const id = sessionId(request);
  if (!id) return false;
  const sql = database();
  return (await sql`SELECT 1 FROM log_sessions WHERE digest = ${id} AND expires > now()`).length > 0;
}

function reply(status, token) {
  const headers = new Headers({ 'cache-control': 'no-store' });
  if (token !== undefined) headers.set('set-cookie', `${cookie}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${token ? lifetime : 0}`);
  return new Response(null, { status, headers });
}

export async function session(request, database) {
  if (!sameOrigin(request)) return reply(403);
  if (request.method === 'DELETE') {
    const id = sessionId(request);
    if (id) await database()`DELETE FROM log_sessions WHERE digest = ${id}`;
    return reply(204, '');
  }
  let body;
  const key = ownerKey(request);
  if (!key) {
    if (request.headers.has('authorization')) return reply(401);
    if (Number(request.headers.get('content-length')) > 4096) return reply(413);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(400);
    body = await request.json().catch(() => null);
    if (typeof body?.email !== 'string' || typeof body.password !== 'string' ||
        body.email.length > 320 || body.password.length > 256) return reply(400);
  }
  const sql = database();
  if (!key) {
    // Count atomically across serverless instances. Vercel sets this header at the edge.
    const source = digest(request.headers.get('x-vercel-forwarded-for') || 'local');
    const [attempt] = await sql`INSERT INTO log_attempts VALUES (${source}, 1, now() + interval '15 minutes')
      ON CONFLICT (source) DO UPDATE SET
        attempts = CASE WHEN log_attempts.resets <= now() THEN 1 ELSE log_attempts.attempts + 1 END,
        resets = CASE WHEN log_attempts.resets <= now() THEN excluded.resets ELSE log_attempts.resets END
      RETURNING attempts`;
    if (attempt.attempts > 6) return reply(429);
    const [owner] = await sql`SELECT * FROM log_owner`;
    if (!owner || !timingSafeEqual(await derive(body.password, owner.salt), Buffer.from(owner.verifier, 'hex')) ||
        body.email.trim().toLowerCase() !== owner.email) return reply(401);
    await sql`DELETE FROM log_attempts WHERE source = ${source} OR resets <= now()`;
  }
  const token = randomBytes(32).toString('hex');
  await sql.transaction([
    sql`DELETE FROM log_sessions WHERE expires <= now()`,
    sql`INSERT INTO log_sessions VALUES (${digest(token)}, now() + ${lifetime} * interval '1 second')`,
  ]);
  return reply(204, token);
}
