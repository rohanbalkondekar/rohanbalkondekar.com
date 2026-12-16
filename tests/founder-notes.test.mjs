import test from 'node:test';
import assert from 'node:assert/strict';
import { noteDescription, noteImage, noteMarkdown, renderNote, renderPage } from '../founder/render.mjs';
import { readNote, readNoteDates } from '../founder/store.mjs';
const note = { day: '2026-12-14', title: 'Day 5: Janitor & <CEO>', body: 'Read an [article](https://x.com/a).\n\nShipped it.</script>', timeZone: 'Asia/Kuala_Lumpur', createdAt: '2026-12-13T17:00:00.000Z', updatedAt: '2026-12-13T17:00:00.000Z' };
const older = { ...note, day: '2026-12-13', title: 'Day 4' };
test('a note page carries its own canonical, share and BlogPosting metadata', () => {
  const html = renderNote(note, { older });
  assert.match(html, /<title>Day 5: Janitor &amp; &lt;CEO&gt; \| Rohan Balkondekar<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/rohanbalkondekar\.com\/founder-notes\/2026-12-14">/);
  assert.match(html, /<meta property="og:type" content="article">/);
  assert.match(html, /<link rel="alternate" type="text\/markdown" href="\/founder-notes\/2026-12-14\.md">/);
  assert.match(html, /Previous day: <a href="\/founder-notes\/2026-12-13"/);
  assert.doesNotMatch(html, /Next day/);
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(data['@type'], 'BlogPosting');
  assert.equal(data.headline, note.title);
  // 17:00 UTC on the 13th is already the 14th in Kuala Lumpur.
  assert.deepEqual([data.datePublished, data.dateModified], ['2026-12-14', '2026-12-14']);
});
test('note and archive have a separate theme control and the note date stands on its own', () => {
  const article = renderNote(note);
  for (const html of [article, renderPage([note])]) {
    const header = html.match(/<header>(.*?)<\/header>/s)[1];
    const nav = header.match(/<nav[^>]*>(.*?)<\/nav>/s)[1];
    assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(match => match[1]), ['/writing', '/live-log', '/agent-log']);
    assert.doesNotMatch(nav, /<button/);
    assert.match(header, /<button class="theme"[^>]+aria-label=/);
  }
  assert.match(article, /rel="author">Rohan Balkondekar<\/a> · <\/span><time datetime="2026-12-14">Monday, 14 December 2026<\/time>/);
});
test('the share image is the thumbnail of the day\'s own episode, else the site image', () => {
  const fallback = 'https://rohanbalkondekar.com/og-v4.png', yesterday = 'See [yesterday’s video](https://youtu.be/lIF5h-MVU9M) and the [Day 4 video](https://youtu.be/lIF5h-MVU9M).';
  assert.equal(noteImage({ title: 'Day 5: Janitor', body: yesterday }), fallback);
  assert.equal(noteImage({ title: 'Day 50: Later', body: '[Day 5 video](https://youtu.be/abcdefghi_1)' }), fallback);
  assert.equal(noteImage({ title: 'A day off', body: '[Day 5 video](https://youtu.be/abcdefghi_1)' }), fallback);
  const thumbnail = 'https://i.ytimg.com/vi/abcdefghi_1/maxresdefault.jpg';
  const html = renderNote({ ...note, body: `${yesterday}\n\n[Day 5 video](https://youtu.be/abcdefghi_1)` });
  for (const tag of ['property="og:image"', 'name="twitter:image"']) assert.ok(html.includes(`<meta ${tag} content="${thumbnail}">`));
  assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]).image, thumbnail);
});
// Stands in for the database client: records each query and returns the given rows.
const fakeSql = rows => { const calls = []; return { calls, query: async (...call) => { calls.push(call); return rows; } }; };
const row = day => ({ day, title: day, body: 'Text', time_zone: null, created_at: `${day}T10:00:00Z`, updated_at: `${day}T10:00:00Z` });
test('a day is read with its neighbours only, and impossible dates never reach the database', async () => {
  const sql = fakeSql(['2026-12-10', '2026-12-14', '2026-12-12'].map(row));
  const { note, newer, older } = await readNote(sql, '2026-12-12');
  assert.deepEqual([older.day, note.day, newer.day], ['2026-12-10', '2026-12-12', '2026-12-14']);
  assert.deepEqual(sql.calls.map(([, params]) => params), [['2026-12-12']]);
  assert.equal((await readNote(sql, '2026-12-11')).note, undefined);
  const untouched = fakeSql([]);
  for (const day of ['2026-02-30', '2026-13-01', '0000-01-01']) assert.deepEqual(await readNote(untouched, day), {});
  assert.equal(untouched.calls.length, 0);
  await assert.rejects(readNote({ query: async () => { throw new Error('down'); } }, '2026-12-12'), /down/);
});
test('the sitemap reads every day without note bodies', async () => {
  const sql = fakeSql([row('2026-12-14')]);
  assert.deepEqual(await readNoteDates(sql), [{ day: '2026-12-14', updatedAt: '2026-12-14T10:00:00.000Z' }]);
  assert.doesNotMatch(sql.calls[0][0], /body|limit/i);
});
test('descriptions are plain text, skip link-only lines and end at a word', () => {
  assert.equal(noteDescription('[Watch the video](https://youtu.be/x)\n\nhttps://youtu.be/x\n\n![](/log-images/1)\n\nRead **an** [article](https://x.com/a).'), 'Read an article.');
  const long = noteDescription('word '.repeat(100));
  assert.ok(long.length <= 156 && long.endsWith('word…'));
});
test('the archive keeps its day anchors and links to each note page', () => {
  const html = renderPage([note, older]);
  assert.match(html, /id="d2026-12-14"/);
  assert.match(html, /<h2><a href="#d2026-12-14">/);
  assert.match(html, /<a href="\/founder-notes\/2026-12-14">/);
});
test('note Markdown names the site index and keeps the body as written', () => {
  const md = noteMarkdown(note);
  assert.match(md, /^# Day 5: .*\n\n> Site index: /);
  assert.ok(md.endsWith(`${note.body}\n`));
});
