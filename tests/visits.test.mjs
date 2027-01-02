import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { AsyncLocalStorage } from 'node:async_hooks';
import { globSync, readFileSync } from 'node:fs';
import config from '../next.config.ts';
import * as agentLog from '../agent-log/render.mjs';
import * as blog from '../blog/posts.mjs';
import * as founder from '../founder/render.mjs';
import * as growth from '../growth/render.mjs';
import * as log from '../live-log/render.mjs';
import * as rejections from '../rejections/render.mjs';
globalThis.AsyncLocalStorage = AsyncLocalStorage; // Next's own config tester looks for it there
const { default: next } = await import('next/experimental/testing/server.js');
const SITE = 'https://rohanbalkondekar.com', root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const ask = (path, request) => next.unstable_getResponseFromNextConfig({ url: SITE + path, nextConfig: config, ...request });
const post = blog.parsePost('a', '---\ntitle: A\ndate: 2026-01-01\n---\nBody'), book = { ...post, book: true };
const note = { day: '2026-12-14', title: 'A', body: 'B', updatedAt: '2026-12-14T00:00:00Z' }, figures = { total: {}, platforms: [], releases: [] }, asks = JSON.parse(read('rejections/data.json'));
// Every public page: its address, the file that serves it, what that returns, and its Markdown version.
const pages = [
  ['/', 'index.html', read('index.html'), read('index.md')],
  ['/sale', 'app/sale/page.tsx', read('app/sale/page.tsx'), read('app/sale.md/route.ts')],
  ['/writing', 'app/writing/route.ts', blog.renderIndex([post]), blog.indexMarkdown([post])],
  ['/writing/a', 'app/writing/[slug]/route.ts', blog.renderPost(post), blog.postMarkdown(post)],
  ['/writing/a', 'app/writing/[slug]/route.ts', blog.renderPost(book), blog.postMarkdown(book)],
  ['/founder-notes', 'app/founder-notes/route.ts', founder.renderPage([note]), founder.notesMarkdown([note])],
  ['/founder-notes/2026-12-14', 'app/founder-notes/[day]/route.ts', founder.renderNote(note), founder.noteMarkdown(note)],
  ['/live-log', 'app/live-log/route.ts', log.renderPage([]), log.logMarkdown([])],
  ['/night-log', 'app/night-log/route.ts', log.renderPage([], { log: 'night' }), log.logMarkdown([], 'night')],
  ['/agent-log', 'app/agent-log/route.ts', agentLog.renderPage([]), agentLog.logMarkdown([])],
  ['/growth', 'app/growth/route.ts', growth.page(figures), growth.markdown(figures)],
  ['/rejections', 'app/rejections/route.ts', rejections.renderPage(asks), rejections.rejectionsMarkdown(asks)],
];
test('every page but the workout log loads the script once, and no Markdown version does', () => {
  const routes = globSync('app/**/{page.tsx,route.ts}', { cwd: root }).filter(file => file.endsWith('page.tsx') || read(file).includes('text/html'));
  assert.deepEqual(routes.filter(file => !pages.some(([, served]) => served === file)), ['app/workout/page.tsx']);
  for (const [path, , html, markdown] of pages) assert.deepEqual([html, markdown].map(text => text.split('<script defer src="/visits.js"').length - 1), [1, 0], path);
  for (const file of ['app/layout.tsx', ...globSync('app/workout/**/*.tsx', { cwd: root })]) assert.doesNotMatch(read(file), /visits/, file);
  assert.match(read('scripts/prepare-static.mjs'), /"visits\.js"/);
});
test('asking any page for Markdown still returns its .md address', async () => {
  for (const [path] of pages) {
    const answer = await ask(path, { headers: { accept: 'text/markdown' } });
    assert.equal(next.getRewrittenUrl(answer), `${SITE}${path === '/' ? '/index' : path}.md`);
    assert.equal(answer.headers.get('vary'), 'Accept');
  }
});
test('PostHog is reached through /ingest, but never by a browser signed in to the journal', async () => {
  for (const [path, url] of [
    ['/ingest/static/array.full.js', 'https://us-assets.i.posthog.com/static/array.full.js'],
    ['/ingest/array/phc_x/config?ip=0', 'https://us-assets.i.posthog.com/array/phc_x/config?ip=0'],
    ['/ingest/i/v0/e/?ip=0', 'https://us.i.posthog.com/i/v0/e?ip=0'],
  ]) {
    assert.equal(next.getRewrittenUrl(await ask(path)), url);
    assert.equal(next.isRewrite(await ask(path, { cookies: { '__Host-log-session': 'x' } })), false);
  }
});
test('every address but PostHog’s still loses its trailing slash, without leaving the site', async () => {
  const redirect = async path => next.getRedirectUrl(await ask(path));
  assert.equal(await redirect('/writing/?a=b'), `${SITE}/writing?a=b`);
  assert.equal(await redirect('/founder-notes/2026-12-14/'), `${SITE}/founder-notes/2026-12-14`);
  for (const path of ['/', '/ingest/i/v0/e/', '//example.com/', '/%5Cexample.com/']) assert.equal(await redirect(path), null, path);
  assert.equal('trailingSlash' in JSON.parse(read('vercel.json')), false); // Vercel would redirect PostHog's addresses before these rules run
});
test('?me=1 leaves a browser out, later visits keep it out, and ?me=0 counts it again', async () => {
  const cookie = async (path, me) => (await ask(path, { cookies: me ? { me } : {} })).headers.get('set-cookie');
  assert.match(await cookie('/?me=1'), /^me=1; Path=\/; Max-Age=34560000; Secure/);
  assert.match(await cookie('/sale', '1'), /^me=1; Path=\/; Max-Age=34560000; Secure/);
  assert.match(await cookie('/writing?me=0', '1'), /^me=1; Path=\/; Max-Age=0; Secure/);
  assert.equal(await cookie('/writing'), null);
});
// Opens a page in a made-up browser. Returns the address of the script it adds once the page has loaded, and the options PostHog starts with.
function open({ hostname = 'rohanbalkondekar.com', top = 'the page', cookie = '', find = () => null, body = {}, ...navigator } = {}) {
  const added = [], loaded = [];
  let options;
  vm.runInNewContext(read('visits.js'), {
    navigator, location: { hostname }, top, self: 'the page', addEventListener: (event, run) => event === 'load' && loaded.push(run), posthog: { init: (_token, given) => { options = given; } },
    document: { cookie, body, querySelector: find, createElement: () => ({}), head: { append: (...tags) => added.push(...tags) } },
  });
  assert.equal(added.length, 0, 'nothing may load before the page has');
  loaded.forEach(run => run());
  const library = added.find(tag => tag.src);
  library?.onload();
  return { src: library?.src, options };
}
test('only people on the real site are counted', () => {
  assert.equal(open({ cookie: 'theme=me=1; same=1' }).src, '/ingest/static/array.full.js');
  for (const left of [{ hostname: 'localhost' }, { hostname: 'site-git-branch.vercel.app' }, { top: 'PostHog' }, { cookie: 'a=b; me=1' }, { webdriver: true }, { doNotTrack: '1' }, { globalPrivacyControl: true }]) assert.equal(open(left).src, undefined, JSON.stringify(left));
});
test('no full address, phone number or typed command leaves the browser', () => {
  const { api_host, mask_personal_data_properties, enable_recording_console_log, before_send, session_recording: { maskAllInputs, maskTextFn, maskAttributeFn, maskCapturedNetworkRequestFn } } = open().options;
  assert.equal(api_host, '/ingest');
  const sent = before_send({ event: '$autocapture', properties: { $current_url: `${SITE}/live-log#key=secret`, $heatmap_data: { [`${SITE}/?email=a@b.c`]: [] }, $elements_chain: 'a:href="https://wa.me/60123456789?text=Hello"text="+60 12-345 6789"' } });
  assert.equal(JSON.stringify(sent.properties), JSON.stringify({ $current_url: `${SITE}/live-log`, $heatmap_data: { [`${SITE}/`]: [] }, $elements_chain: 'a:href="https://wa.me/"text=""' }));
  assert.deepEqual([maskAllInputs, mask_personal_data_properties, enable_recording_console_log], [true, true, false]);
  assert.equal(maskAttributeFn('href', 'tel:+60123456789'), 'tel:');
  assert.equal(maskAttributeFn('href', 'https://www.youtube.com/watch?v=abc_-123&t=9'), 'https://www.youtube.com/watch?v=abc_-123'); // which video was opened
  assert.equal(maskCapturedNetworkRequestFn({ name: `${SITE}/live-log#key=secret` }).name, `${SITE}/live-log`);
  assert.equal(maskTextFn('Call +60 12-345 6789', { closest: () => null }), 'Call ');
  assert.equal(maskTextFn('guest$ secret', { closest: selector => selector === '#out' }), '****** ******');
});
test('events name the open tab, and a book page reports how far it was turned', () => {
  const tab = open({ find: selector => selector === '.media-nav [aria-current]' ? { textContent: 'Videos' } : null }).options.before_send({ event: '$pageview', properties: {} });
  assert.equal(tab.properties.tab, 'Videos');
  const last = { getBoundingClientRect: () => ({ right: 700 }) }; // the book's last page ends 700 to the right of what is in view, after 300 already turned
  const left = open({ find: selector => selector === '.return-page' ? last : null, body: { scrollLeft: 300, clientWidth: 100 } }).options.before_send({ event: '$pageleave', properties: { $prev_pageview_max_content_percentage: 1 } });
  assert.equal(left.properties.$prev_pageview_max_content_percentage, 0.4);
  // The parts of the pages that visits.js looks for.
  assert.match(read('index.html'), /class="media-nav"/);
  assert.match(blog.renderPost(book), /class="return-page"/);
  assert.match(agentLog.renderPage([]), /<main class="screen">[\s\S]*<div id="out"/);
});
