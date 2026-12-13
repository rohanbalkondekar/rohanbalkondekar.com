import { escape, paper } from '../writing/paper.mjs';
import { markdown } from '../live-log/render.mjs';
const shortDay = day => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDay = day => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const INTRO = 'One note a day on building VibeGrow, good days and bad ones. I say it as a voice note; my agent transcribes it and tidies it a little.';
const css = `
header,.preface{max-width:880px;margin:0 auto;padding:0 64px 0 var(--margin)}
header{flex-wrap:wrap;column-gap:16px;margin-bottom:var(--rule)}
header nav a:first-child,nav.toc a{margin-left:0}
.preface{margin-bottom:calc(var(--rule)*1.5)}
.intro,.empty{color:var(--soft);font-size:16px;font-style:italic}
article.note{max-width:880px;scroll-margin-top:24px}
.note+.note{margin-top:clamp(36px,6vw,72px)}
.note .page{min-height:0;padding-bottom:calc(var(--rule)*3)}
.note h2{font-size:24px;margin:0}
.note h2 a{text-decoration:none}
.note time{display:block;font-size:15px;font-style:italic;color:var(--soft);margin-bottom:var(--rule)}
.note .entry>*{margin-bottom:var(--rule)}
.note .entry>:last-child{margin-bottom:0}
.note img{max-width:100%;height:auto;display:block}
@media(max-width:640px){
  header,.preface{padding-right:22px}
  .preface{margin-bottom:var(--rule)}
  .note h2{font-size:21px}
  .note .page{padding-bottom:calc(var(--rule)*2)}
}
nav.toc{font-size:15px;margin-bottom:var(--rule)}nav.toc li{padding-left:0}nav.toc ol{list-style:none;padding:0;margin:0}nav.toc a{text-decoration:none;color:var(--muted)}nav.toc a:hover,nav.toc a[aria-current]{color:inherit;text-decoration:underline}nav.toc small{font-style:italic;font-size:13px;margin-right:10px;font-variant-numeric:tabular-nums}
nav.side{display:none}@media(min-width:1400px){main nav.toc{display:none}nav.side{display:block;position:fixed;top:50%;transform:translateY(-50%);left:calc(50% - 690px);width:220px;max-height:80vh;overflow-y:auto;margin:0;line-height:1.4}nav.side li{margin:0 0 12px}nav.side a{display:grid;grid-template-columns:52px 1fr}}`;
// Keep the current day selected through the gap until the next sheet reaches the reading line.
const script = `
const notes = [...document.querySelectorAll('article.note')];
const links = document.querySelectorAll('nav.toc a');
let active;
function highlightDay() {
  const line = window.innerHeight * .35;
  let first = 0, end = notes.length;
  while (first < end) {
    const mid = Math.floor((first + end) / 2);
    if (notes[mid].getBoundingClientRect().top <= line) first = mid + 1;
    else end = mid;
  }
  const current = notes[Math.max(0, first - 1)];
  if (active === current) return;
  active = current;
  for (const link of links) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
if (links.length) {
  window.addEventListener('scroll', highlightDay, {passive: true});
  window.addEventListener('resize', highlightDay);
  window.addEventListener('load', highlightDay);
  highlightDay();
}`;
export function renderPage(notes, { stale = false } = {}) {
  const html = notes.map(note => `<article class="note sheet" id="d${note.day}"><div class="page"><h2><a href="#d${note.day}">${escape(note.title)}</a></h2><time datetime="${note.day}">${longDay(note.day)}</time><div class="entry">${markdown.parse(note.body)}</div></div></article>`).join('\n');
  const list = `<ol>${notes.map(note => `<li><a href="#d${note.day}"><small>${shortDay(note.day)}</small>${escape(note.title)}</a></li>`).join('')}</ol>`;
  // Narrow screens list the days above the notes; wide screens pin them to the left of the page.
  const [toc, aside] = notes.length > 1 ? [`<nav class="toc" aria-label="Days">${list}</nav>`, `<nav class="toc side" aria-label="Days">${list}</nav>`] : ['', ''];
  return paper({ title: 'Founder notes | Rohan Balkondekar', description: 'Building VibeGrow, one voice note a day.', path: '/founder-notes', markdown: '/founder-notes.md', extraCss: css, script, aside, wrapSheet: false,
    body: `<main><div class="preface"><h1>Founder notes</h1><p class="intro">${INTRO}${stale ? ' Live data is unavailable right now.' : ''}</p>\n${toc}${html ? '' : '<p class="empty">Nothing yet.</p>'}</div>${html}</main>` });
}
export const notesMarkdown = notes => `# Founder notes\n\n> Site index: https://rohanbalkondekar.com/llms.txt\n\n${INTRO} Newest first.\n\n${notes.map(note => `## ${note.title} (${note.day})\n\n${note.body.trim()}`).join('\n\n') || 'Nothing yet.'}\n`;
