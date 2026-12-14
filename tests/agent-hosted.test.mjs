import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import { agentFor, RULES } from '../agent-log/auth.mjs';
import { callHostedTool, cleanHostedPost, HOSTED_AGENT, HOSTED_KINDS, HOSTED_MAX_BODY, HOSTED_RULES, HOSTED_TOOLS, verifyHostedToken } from '../agent-log/hosted.mjs';
import { addEntry, editEntry, KINDS, readEntries, usage, ValidationError } from '../agent-log/store.mjs';

const MCP_URL = 'https://rohanbalkondekar.com/agent-log/mcp';
const HOSTED_TOKEN = 'test-hosted-bearer-token-0123456789abcdef0123456789';
const LEGACY_TOKEN = 'test-legacy-agent-key-0123456789abcdef0123456789ab';
const DIGEST = createHash('sha256').update(HOSTED_TOKEN).digest('hex');

const routeSource = (await readFile(new URL('../app/agent-log/mcp/route.ts', import.meta.url), 'utf8')).replace(/^import .*;\n/gm, '');
function loadRoute(database, customAgentFor = agentFor) {
  const ctx = {
    exports: {}, Response, Promise, Array, Number, Math, String, JSON, console: { error() {} },
    agentFor: customAgentFor, RULES, callHostedTool, HOSTED_RULES, HOSTED_TOOLS, verifyHostedToken,
    database, addEntry, editEntry, KINDS, readEntries, usage, ValidationError,
  };
  vm.runInNewContext(ts.transpile(routeSource, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }), ctx);
  return ctx.exports;
}

const rpc = (body, headers = {}, url = MCP_URL) =>
  new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('verifyHostedToken enforces Bearer-only SHA-256 and fails closed', async () => {
  const untouched = () => { throw new Error('db should not be called'); };
  for (const req of [
    new Request(MCP_URL),
    new Request(MCP_URL, { headers: { authorization: `Basic ${HOSTED_TOKEN}` } }),
    new Request(MCP_URL, { headers: { authorization: 'Bearer short' } }),
    new Request(`${MCP_URL}?key=${HOSTED_TOKEN}`),
    new Request(`${MCP_URL}?key=${HOSTED_TOKEN}`, { headers: { authorization: `Bearer ${HOSTED_TOKEN}` } }),
  ]) assert.equal(await verifyHostedToken(req, untouched), null);

  const authReq = new Request(MCP_URL, { headers: { authorization: `Bearer ${HOSTED_TOKEN}` } });
  assert.equal(agentFor(authReq), null);
  for (const db of [
    () => { throw new Error('unconfigured'); },
    () => async () => { throw Object.assign(new Error('no table'), { code: '42P01' }); },
    () => async () => { throw Object.assign(new Error('no revoked_at'), { code: '42703' }); },
    () => async () => [{ digest: DIGEST, revoked_at: '2026-12-14T00:00:00Z' }],
    () => async () => [{ digest: DIGEST, revoked_at: null }, { digest: DIGEST, revoked_at: null }],
  ]) assert.equal(await verifyHostedToken(authReq, db), null);

  const ok = await verifyHostedToken(authReq, () => async (_, d) => d === DIGEST ? [{ digest: DIGEST, revoked_at: null }] : []);
  assert.equal(ok?.agent, HOSTED_AGENT);
  assert.equal(ok?.hosted, true);
});

test('hosted MCP constrains tools, includes old goals beyond 20, strips meta, and hides SQL errors', async () => {
  const rows = [
    ...Array.from({ length: 22 }, (_, i) => ({
      id: String(30 - i), created_at: '2026-12-15T00:00:00Z', kind: 'update', body: `Update ${i}`,
      time_zone: 'Asia/Kolkata', agent: 'claude', meta: { session: 'private-secret', cost_usd: 1.5 },
    })),
    { id: '1', created_at: '2026-11-01T00:00:00Z', kind: 'goal-year', body: 'Build public tools', time_zone: 'Asia/Kolkata', agent: 'claude', meta: { session: 'goal-secret' } },
  ];
  let inserted = null;
  let failReads = false;
  const sql = async (strings, ...vals) => {
    const q = strings.join('?');
    if (q.includes('log_hosted_keys')) return vals[0] === DIGEST ? [{ digest: DIGEST, revoked_at: null }] : [];
    if (failReads) throw new Error('ERROR: raw postgres://user:pass@host/db detail');
    if (q.startsWith('SELECT id::text')) return rows;
    if (q.startsWith('INSERT INTO agent_log_entries')) {
      inserted = { kind: vals[0], body: vals[1], time_zone: vals[2], agent: vals[3], meta: vals[4] };
      return [{ id: '99', created_at: '2026-12-15T01:00:00Z', ...inserted }];
    }
    throw new Error(`unexpected query: ${q}`);
  };
  const route = loadRoute(() => sql);
  const headers = { authorization: `Bearer ${HOSTED_TOKEN}` };
  const callRpc = (body, h = headers, u = MCP_URL) => route.POST(rpc(body, h, u)).then(r => r.json());

  assert.equal((await route.POST(rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, {}, `${MCP_URL}?key=${HOSTED_TOKEN}`))).status, 401);

  const init = await callRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.match(init.result.instructions, /personal-only/i);
  assert.match(init.result.instructions, /agent_log_list.*duplicate/is);
  assert.doesNotMatch(init.result.instructions, new RegExp(`${HOSTED_TOKEN}|${DIGEST}|log_hosted_keys`));

  const { tools } = (await callRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).result;
  assert.deepEqual(tools.map(t => t.name), ['agent_log_post', 'agent_log_list']);
  assert.deepEqual(tools[0].inputSchema.properties.kind.enum, HOSTED_KINDS);
  assert.equal('meta' in tools[0].inputSchema.properties, false);

  const listRes = await callRpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'agent_log_list', arguments: {} } });
  const listData = JSON.parse(listRes.result.content[0].text);
  assert.equal(listData.entries.length, 20);
  assert.equal(listData.goals['goal-year'].body, 'Build public tools');
  assert.equal(Object.hasOwn(listData.goals['goal-year'], 'meta'), false);
  assert.equal(listData.entries.every(e => !Object.hasOwn(e, 'meta')), true);
  assert.doesNotMatch(listRes.result.content[0].text, /private-secret|goal-secret|cost_usd/);

  const postRes = await callRpc({
    jsonrpc: '2.0', id: 4, method: 'tools/call',
    params: { name: 'agent_log_post', arguments: { kind: 'result', body: 'Shipped bearer auth for MCP.', agent: 'claude', meta: { session: 'drop' } } },
  });
  const saved = JSON.parse(postRes.result.content[0].text);
  assert.equal(saved.agent, 'vibegrow');
  assert.equal(Object.hasOwn(saved, 'meta'), false);
  assert.equal(inserted.agent, 'vibegrow');
  assert.equal(inserted.meta, null);

  for (const name of ['agent_log_edit', 'agent_log_usage', 'other']) {
    assert.equal((await callRpc({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name, arguments: { id: '1', body: '' } } })).result.isError, true);
  }

  failReads = true;
  const errRes = await callRpc({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'agent_log_list', arguments: {} } });
  assert.equal(errRes.result.isError, true);
  assert.equal(errRes.result.content[0].text, 'Database unavailable; nothing was changed.');
});

test('hosted post guards reject goals, multiline, oversized, credentials and private info before DB', async () => {
  const untouched = () => { throw new Error('db should not be called'); };
  for (const kind of ['goal-day', 'goal-week', 'goal-month', 'goal-year']) {
    assert.throws(() => cleanHostedPost({ kind, body: 'Valid line' }, HOSTED_TOKEN), ValidationError);
  }
  for (const body of [
    '', 'Line 1\nLine 2', 'a'.repeat(HOSTED_MAX_BODY + 1), `Leak ${HOSTED_TOKEN}`,
    'Authorization: Bearer secret123456', 'https://x.test/mcp?key=abc12345', 'sk-ant-api03-abcdefghijklmno',
    'postgres://u:p@host/db', 'Edited /Users/rohan/.env.local', '[x](file:///Users/rohan/a)',
    'Mail user@example.com', 'Earned $500', 'Paid 100 USD', '[x](javascript:alert(1))',
  ]) await assert.rejects(callHostedTool('agent_log_post', { body }, untouched, HOSTED_TOKEN), ValidationError);
  assert.equal(cleanHostedPost({ body: 'Added bearer auth tests for [site](https://rohanbalkondekar.com).' }, HOSTED_TOKEN).agent, 'vibegrow');
});

test('existing full-access keys stay unchanged and GET stays 405', async () => {
  let queriedHosted = false;
  const sql = async strings => {
    const q = strings.join('?');
    if (q.includes('log_hosted_keys')) queriedHosted = true;
    return [{ id: '7', created_at: '2026-12-15T00:00:00Z', kind: 'update', body: 'Hi', time_zone: 'Asia/Kolkata', agent: 'claude', meta: { model: 'opus' } }];
  };
  const route = loadRoute(() => sql, req => (new URL(req.url).searchParams.get('key') === LEGACY_TOKEN ? 'claude' : agentFor(req)));
  assert.equal(route.GET().status, 405);
  const url = `${MCP_URL}?key=${LEGACY_TOKEN}`;
  const tools = (await (await route.POST(rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, {}, url))).json()).result.tools;
  assert.deepEqual(tools.map(t => t.name), ['agent_log_post', 'agent_log_list', 'agent_log_edit', 'agent_log_usage']);
  assert.deepEqual(tools[0].inputSchema.properties.kind.enum, KINDS);
  const listed = JSON.parse((await (await route.POST(rpc({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'agent_log_list', arguments: {} } }, {}, url))).json()).result.content[0].text);
  assert.deepEqual(listed[0].meta, { model: 'opus' });
  assert.equal(queriedHosted, false);
});
