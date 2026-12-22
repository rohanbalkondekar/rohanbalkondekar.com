import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import { sameOrigin } from '../live-log/auth.mjs';
import { read, sync } from '../workout/store.mjs';
const source = (await readFile(new URL('../app/workout/api/workouts/route.ts', import.meta.url), 'utf8')).replace(/^import .*;\n/gm, '');
function route() {
  const state = { signedIn: false, key: false, writes: [] };
  const context = {
    exports: {}, Response, console, process: { env: { NODE_ENV: 'production' } }, sameOrigin, read, sync,
    ownerKey: () => state.key, signedIn: async () => state.signedIn,
    database: () => async (query, ...values) => { if (query.join('').includes('INSERT')) state.writes.push(values); return []; },
  };
  vm.runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }), context);
  return { state, api: context.exports };
}
const url = 'https://example.test/workout/api/workouts';
const post = (api, body, headers = { origin: 'https://example.test' }) => api.POST(new Request(url, { method: 'POST', headers, body }));
const record = { id: 'one', planId: 'A', endedAt: '2026-12-01T10:00:00.000Z', logs: [] };

test('workouts are private, and writes need the owner on this site or the owner key', async () => {
  const { api, state } = route(), body = JSON.stringify({ sessions: [record] });
  assert.equal((await api.GET(new Request(url))).status, 401);
  assert.equal((await post(api, body)).status, 401);
  state.signedIn = true;
  assert.equal((await post(api, body, { origin: 'https://evil.test' })).status, 401);
  assert.equal((await post(api, body, {})).status, 401);
  assert.equal(state.writes.length, 0);
  assert.equal((await api.GET(new Request(url))).status, 200);
  assert.equal((await post(api, body)).status, 200);
  assert.equal(state.writes[0][0], 'rohan');
  state.signedIn = false; state.key = true;
  assert.equal((await post(api, body, {})).status, 200);
});
test('malformed requests are refused before storage', async () => {
  const { api, state } = route(); state.signedIn = true;
  for (const body of ['{', 'null', '[1', '{"sessions":{}}']) assert.equal((await post(api, body)).status, 400);
  assert.equal((await post(api, 'x'.repeat(4_000_001))).status, 413);
  assert.equal(state.writes.length, 0);
});
test('one bad record is reported and does not block the others, and future clocks are pulled back', async () => {
  const writes = [], sql = async (query, ...values) => { if (query.join('').includes('INSERT')) writes.push(values); return []; };
  const result = await sync(sql, 'rohan', { sessions: [{ id: 'bad' }, record, { ...record, id: 'ahead', updatedAt: '2999-01-01T00:00:00.000Z' }], draft: { nonsense: true } });
  assert.deepEqual(result.rejected, ['bad']);
  const stored = JSON.parse(writes[0][1]);
  assert.deepEqual(stored.map(s => s.id), ['one', 'ahead']);
  assert.equal(stored[0].updatedAt, record.endedAt, 'records from the first version get a stamp');
  assert.ok(Date.parse(stored[1].updatedAt) <= Date.now());
  assert.equal(writes.length, 1, 'an invalid draft is ignored');
});
