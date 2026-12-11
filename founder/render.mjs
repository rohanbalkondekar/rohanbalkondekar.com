import { escape, paper } from '../writing/paper.mjs';
import { markdown } from '../live-log/render.mjs';
const longDay = day => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const INTRO = 'One note a day on building VibeGrow, good days and bad ones. I say it as a voice note; my agent transcribes it and tidies it a little.';
const css = `.intro{color:#8a8175;font-size:15px;font-style:italic;margin-bottom:var(--rule)}article.note h2{font-size:21px;margin:calc(var(--rule)*2) 0 0}article.note h2 a{text-decoration:none}article.note time{display:block;font-size:13px;font-style:italic;color:#a69c8e;margin-bottom:var(--rule)}article.note>div>*{margin-bottom:var(--rule)}article.note img{max-width:100%;height:auto;display:block}.empty{color:#a69c8e;font-style:italic}`;
export function renderPage(notes, { stale = false } = {}) {
  const html = notes.map(note => `<article class="note" id="d${note.day}"><h2><a href="#d${note.day}">${escape(note.title)}</a></h2><time datetime="${note.day}">${longDay(note.day)}</time><div>${markdown.parse(note.body)}</div></article>`).join('\n');
  return paper({ title: 'Founder notes | Rohan Balkondekar', description: 'Building VibeGrow, one voice note a day.', path: '/founder-notes', markdown: '/founder-notes.md', extraCss: css,
    body: `<main><h1>Founder notes</h1><p class="intro">${INTRO}${stale ? ' Live data is unavailable right now.' : ''}</p>\n${html || '<p class="empty">Nothing yet.</p>'}</main>` });
}
export const notesMarkdown = notes => `# Founder notes\n\n> Site index: https://rohanbalkondekar.com/llms.txt\n\n${INTRO} Newest first.\n\n${notes.map(note => `## ${note.title} (${note.day})\n\n${note.body.trim()}`).join('\n\n') || 'Nothing yet.'}\n`;
