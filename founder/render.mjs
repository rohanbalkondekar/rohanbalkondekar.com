import { escape, paper } from '../writing/paper.mjs';
import { markdown } from '../live-log/render.mjs';
const shortDay = day => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDay = day => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const INTRO = 'One note a day on building VibeGrow, good days and bad ones. I say it as a voice note; my agent transcribes it and tidies it a little.';
const css = `.intro{color:#8a8175;font-size:15px;font-style:italic;margin-bottom:var(--rule)}article.note h2{font-size:21px;margin:calc(var(--rule)*2) 0 0}article.note h2 a{text-decoration:none}article.note time{display:block;font-size:13px;font-style:italic;color:#a69c8e;margin-bottom:var(--rule)}article.note>div>*{margin-bottom:var(--rule)}article.note img{max-width:100%;height:auto;display:block}.empty{color:#a69c8e;font-style:italic}
nav.toc{font-size:15px;margin-bottom:var(--rule)}nav.toc li{padding-left:0}nav.toc ol{list-style:none;padding:0;margin:0}nav.toc a{text-decoration:none;color:var(--muted)}nav.toc a:hover,nav.toc a.on{color:inherit;text-decoration:underline}nav.toc small{font-style:italic;font-size:13px;margin-right:10px;font-variant-numeric:tabular-nums}
nav.side{display:none}@media(min-width:1400px){main nav.toc{display:none}nav.side{display:block;position:fixed;top:50%;transform:translateY(-50%);left:calc(50% - 440px - 270px);width:230px;max-height:80vh;overflow-y:auto;margin:0;line-height:1.4}nav.side li{margin:0 0 12px}nav.side a{display:grid;grid-template-columns:52px 1fr}}`;
// Highlights the day being read in the contents.
const script = `const links=[...document.querySelectorAll('nav.toc a')],seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.hash==='#'+e.target.id))}),{rootMargin:'0px 0px -70% 0px'});document.querySelectorAll('article.note').forEach(n=>seen.observe(n))`;
export function renderPage(notes, { stale = false } = {}) {
  const html = notes.map(note => `<article class="note" id="d${note.day}"><h2><a href="#d${note.day}">${escape(note.title)}</a></h2><time datetime="${note.day}">${longDay(note.day)}</time><div>${markdown.parse(note.body)}</div></article>`).join('\n');
  const list = `<ol>${notes.map(note => `<li><a href="#d${note.day}"><small>${shortDay(note.day)}</small>${escape(note.title)}</a></li>`).join('')}</ol>`;
  // Narrow screens list the days above the notes; wide screens pin them to the left of the page.
  const [toc, aside] = notes.length > 1 ? [`<nav class="toc" aria-label="Days">${list}</nav>`, `<nav class="toc side" aria-label="Days">${list}</nav>`] : ['', ''];
  return paper({ title: 'Founder notes | Rohan Balkondekar', description: 'Building VibeGrow, one voice note a day.', path: '/founder-notes', markdown: '/founder-notes.md', extraCss: css, script, aside,
    body: `<main><h1>Founder notes</h1><p class="intro">${INTRO}${stale ? ' Live data is unavailable right now.' : ''}</p>\n${toc}${html || '<p class="empty">Nothing yet.</p>'}</main>` });
}
export const notesMarkdown = notes => `# Founder notes\n\n> Site index: https://rohanbalkondekar.com/llms.txt\n\n${INTRO} Newest first.\n\n${notes.map(note => `## ${note.title} (${note.day})\n\n${note.body.trim()}`).join('\n\n') || 'Nothing yet.'}\n`;
