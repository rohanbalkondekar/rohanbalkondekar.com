import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePost, renderPost, renderIndex } from '../blog/posts.mjs';
import { renderPage, logMarkdown } from '../live-log/render.mjs';
import { cleanBody, cleanWhere, whereFrom } from '../live-log/store.mjs';
test('blog frontmatter is required and parsed', () => {
  const post = parsePost('a', '---\ntitle: "Hi: there"\ndate: 2026-11-07\ndraft: true\n---\nBody **bold**');
  assert.deepEqual([post.title, post.date, post.draft], ['Hi: there', '2026-11-07', true]);
  assert.match(renderPost(post), /<strong>bold<\/strong>/);
  assert.throws(() => parsePost('b', 'no frontmatter'), /needs "title"/);
  assert.match(renderPost(post), /<link rel="canonical" href="https:\/\/rohanbalkondekar\.com\/writing\/a">/);
});
test('imported posts stay canonical here and credit the original', () => {
  const html = renderPost(parsePost('m', '---\ntitle: M\ndate: 2024-03-16\nsource: https://medium.com/@rohanbalkondekar/m-8d8794266315\n---\nBody'));
  assert.match(html, /<link rel="canonical" href="https:\/\/rohanbalkondekar\.com\/writing\/m">/);
  assert.match(html, /<a href="https:\/\/medium\.com\/@rohanbalkondekar\/m-8d8794266315">Originally published on Medium<\/a>/);
  assert.equal(parsePost('x', '---\ntitle: X\ndate: 2024-01-01\nsource: javascript:alert(1)\n---\n').source, undefined);
});
test('live log shows each entry in the time zone and place it was written', () => {
  const entry = { id: '3', createdAt: '2026-11-08T09:00:00Z', updatedAt: '2026-11-08T10:30:00Z', body: 'x', timeZone: 'Asia/Kuala_Lumpur', place: 'Kuala Lumpur', editedTimeZone: 'Asia/Taipei', editedPlace: 'Taipei' };
  const html = renderPage([entry]);
  assert.match(html, />17:00<\/a><\/time>/);
  assert.match(html, /<p class="where">Kuala Lumpur · edited 18:30, Taipei<\/p>/);
  assert.match(logMarkdown([entry]), /## Sunday, 8 November 2026, 17:00 \(Kuala Lumpur, GMT\+8\)/);
  assert.deepEqual(cleanWhere({ timeZone: 'Not/AZone', place: '<b>' }), { timeZone: null, place: 'b' });
  assert.deepEqual(cleanWhere({ timeZone: 'Asia/Taipei', place: ' Taipei ' }), { timeZone: 'Asia/Taipei', place: 'Taipei' });
});
test('live log place: IP city only when it is in the device time zone, aliases included', () => {
  const headers = values => name => values[name] ?? '';
  assert.deepEqual(whereFrom(headers({ 'x-vercel-ip-timezone': 'Asia/Kolkata', 'x-vercel-ip-city': 'Pune' }), 'Asia/Calcutta'), { timeZone: 'Asia/Calcutta', place: 'Pune' });
  assert.deepEqual(whereFrom(headers({ 'x-vercel-ip-timezone': 'Europe/Berlin', 'x-vercel-ip-city': 'Frankfurt' }), 'Asia/Kuala_Lumpur'), { timeZone: 'Asia/Kuala_Lumpur', place: 'Kuala Lumpur' }); // VPN
  assert.equal(whereFrom(headers({}), 'Bogus/Zone').place, undefined);
  assert.match(renderPage([{ id: '9', createdAt: '2026-11-08T09:00:00Z', updatedAt: '2026-11-08T09:00:00Z', body: 'x', timeZone: 'Not/AZone' }]), /14:30/); // bad stored zone falls back to IST
});
test('live log groups by IST day and escapes raw HTML', () => {
  const html = renderPage([
    { id: '2', createdAt: '2026-11-07T20:00:00Z', body: '<script>x</script> late' },
    { id: '1', createdAt: '2026-11-07T17:00:00Z', body: 'evening' },
  ]);
  assert.equal((html.match(/<section class="day">/g) ?? []).length, 2); // 01:30 on the 8th and 22:30 on the 7th, IST
  assert.match(html, /Sunday, 8 November 2026[\s\S]*01:30[\s\S]*Saturday, 7 November 2026[\s\S]*22:30/);
  assert.doesNotMatch(html, /<script>x<\/script>/);
  assert.equal(cleanBody('  a\r\nb  '), 'a\nb');
});
const url = process.env.DATABASE_URL;
test('thoughts within an hour join the latest entry', { skip: !url && 'DATABASE_URL not set' }, async t => {
  const { neon } = await import('@neondatabase/serverless');
  const { appendThought, editEntry, readEntries } = await import('../live-log/store.mjs');
  const sql = neon(url);
  if ((await readEntries(sql)).some(entry => Date.now() - Date.parse(entry.createdAt) < 3600e3)) return t.skip('a real entry from the last hour would absorb the test thought');
  const [{ id: oldId }] = await sql`INSERT INTO live_log_entries (body, created_at) VALUES ('old', now() - interval '2 hours') RETURNING id::text AS id`;
  let id;
  try {
    const first = await appendThought(sql, 'test first');
    id = first.id;
    assert.notEqual(first.id, oldId);
    const second = await appendThought(sql, 'test second');
    assert.equal(second.id, first.id);
    assert.equal(second.body, 'test first\n\ntest second');
    assert.equal((await editEntry(sql, id, 'edited')).body, 'edited');
  } finally {
    if (id) await editEntry(sql, id, '');
    await editEntry(sql, oldId, '');
  }
  assert.equal((await readEntries(sql)).some(entry => [id, oldId].includes(entry.id)), false);
});
test('night log: own title and API, hidden from search engines and the nav', () => {
  const html = renderPage([], { log: 'night' });
  assert.match(html, /<h1>Night log<\/h1>/);
  assert.match(html, /api='\/night-log\/api'/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html, /href="\/night-log"/);
  assert.doesNotMatch(renderPage([]), /noindex/);
});

test('founder notes: titled days, safe links, Markdown version', async () => {
  const { renderPage, notesMarkdown } = await import('../founder/render.mjs');
  const note = { day: '2026-12-11', title: 'Day 2 <b>', body: '[ok](https://x.com) [bad](javascript:alert(1))' };
  const html = renderPage([note]);
  assert.match(html, /<h2><a href="#d2026-12-11">Day 2 &lt;b&gt;<\/a><\/h2>/);
  assert.match(html, /<a href="https:\/\/x.com">ok<\/a>/);
  assert.doesNotMatch(html, /href="javascript/i);
  assert.match(notesMarkdown([note]), /## Day 2 <b> \(2026-12-11\)/);
});
test('founder notes give each linked day its own sheet', async () => {
  const { renderPage } = await import('../founder/render.mjs');
  const days = ['2026-12-13', '2026-12-12'];
  const html = renderPage(days.map(day => ({ day, title: day, body: 'Note' })));
  assert.equal(html.match(/class="page"/g).length, days.length);
  for (const day of days) {
    assert.ok(html.includes(`<article class="note sheet" id="d${day}"><div class="page">`));
    assert.ok(html.includes(`href="#d${day}"><small>`));
  }
});
test('live log: javascript: links render as plain text', () => {
  assert.doesNotMatch(renderPage([{ id: '1', createdAt: '2026-12-11T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z', body: '[x](javascript:alert(1))', timeZone: 'Asia/Kolkata' }]), /href="javascript/i);
});
test('writing index: founder notes section sits above stories', () => {
  const html = renderIndex([{ slug: 'a', title: 'A', date: '2026-01-01', book: true, body: '' }]);
  assert.ok(html.indexOf('id="founder"') < html.indexOf('Stories &amp; essays'));
});
test('writing index: three founder notes, then a dots link only when there are more', async () => {
  const script = renderIndex([]).match(/fetch\('\/founder-notes\/api\?limit=4'\)[\s\S]*?(?=<\/script>)/)[0];
  const preview = async count => {
    const list = {}, notes = Array.from({ length: count }, (_, i) => ({ day: `2026-12-1${i}`, title: '<b>"&' }));
    await new Function('fetch', 'document', `return ${script}`)(async () => ({ json: async () => ({ notes }) }), { getElementById: () => list });
    return list.innerHTML;
  };
  const three = await preview(3), four = await preview(4);
  assert.doesNotMatch(three, /class="more"/);
  assert.equal(four.match(/<time /g).length, 3);
  assert.match(four, /<li class="more"><a href="\/founder-notes" aria-label="All founder notes" title="All founder notes">…<\/a><\/li>$/);
  assert.doesNotMatch(four, /<b>/);
  assert.ok(four.includes('&#60;b&#62;&#34;&#38;'));
});

test('a code note puts its original publication after the example and keeps the canonical byline metadata', () => {
  const post = parsePost('sample', '---\ntitle: A code note\ndate: 2024-01-12\nlayout: code\nsource: https://medium.com/@author/original\n---\n```python\nprint(2)\n```');
  const html = renderPost(post);
  assert.match(html, /<h1>A code note<\/h1><p class="muted"><time datetime="2024-01-12">12 January 2024<\/time><\/p>/);
  assert.match(html, /<code class="language-python">print\(2\)[\s\S]*Originally published on Medium/);
  assert.match(html, /"isBasedOn":"https:\/\/medium.com\/@author\/original"/);
  assert.match(html, /rel="canonical" href="https:\/\/rohanbalkondekar.com\/writing\/sample"/);
});
