import { createHash, randomBytes } from 'node:crypto';
import { dirname } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

const [action, file] = process.argv.slice(2);
if (!file || !['issue', 'revoke'].includes(action)) throw new Error('Use issue or revoke followed by the private token file path.');
const sql = neon(process.env.DATABASE_URL);
const digest = key => createHash('sha256').update(key).digest('hex');

if (action === 'issue') {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const token = randomBytes(32).toString('hex');
  await writeFile(file, token + '\n', { flag: 'wx', mode: 0o600 });
  await sql`INSERT INTO log_hosted_keys (digest) VALUES (${digest(token)})`;
  console.log('Scoped token saved to the private file.');
} else {
  const token = (await readFile(file, 'utf8')).trim();
  const rows = await sql`UPDATE log_hosted_keys SET revoked_at = now() WHERE digest = ${digest(token)} AND revoked_at IS NULL RETURNING 1`;
  if (!rows.length) throw new Error('No active token matched that file.');
  console.log('Scoped token revoked.');
}
