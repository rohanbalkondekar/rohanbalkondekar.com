import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { escape, paper, SITE, AUTHOR, writingFooter, WRITING_FOOTER_CSS } from '../writing/paper.mjs';
import { renderBook } from './book/render.mjs';
const dir = path.join(process.cwd(), 'blog', 'posts');
const longDate = value => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export function parsePost(slug, source) {
  const [, head = '', body = source] = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/) ?? [];
  const meta = Object.fromEntries(head.split('\n').filter(Boolean).map(line => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim().replace(/^["']|["']$/g, '')]));
  if (!meta.title || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date ?? '')) throw new Error(`blog/posts/${slug}.md needs "title" and "date: YYYY-MM-DD" frontmatter`);
  return { slug, title: meta.title, date: meta.date, description: meta.description ?? '', source: /^https:\/\//.test(meta.source ?? '') ? meta.source : undefined, draft: meta.draft === 'true', book: meta.layout === 'book', code: meta.layout === 'code', image: body.match(/<img src="([^"]+)"/)?.[1], body };
}
export async function listPosts({ drafts = process.env.NODE_ENV !== 'production' } = {}) {
  const files = (await readdir(dir)).filter(file => file.endsWith('.md'));
  const posts = await Promise.all(files.map(async file => parsePost(file.slice(0, -3), await readFile(path.join(dir, file), 'utf8'))));
  return posts.filter(post => drafts || !post.draft).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}
const shortDate = value => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export function renderIndex(posts) {
  const books = posts.filter(post => post.book), notes = posts.filter(post => !post.book);
  const draft = post => post.draft ? ' <span class="muted">(draft)</span>' : '';
  // Essays get their plate, description and full date. Posts are grouped by year with the day written in the margin.
  const stories = `<ul class="stories">${books.map(post => `<li>${post.image ? `<a class="plate" href="/writing/${post.slug}" tabindex="-1" aria-hidden="true"><img src="${escape(post.image)}" alt="" loading="lazy"></a>` : ''}<div><a href="/writing/${post.slug}">${escape(post.title)}</a>${draft(post)}${post.description ? `<small>${escape(post.description)}</small>` : ''}<time datetime="${post.date}">${longDate(post.date)}</time></div></li>`).join('\n')}</ul>`;
  const years = [...new Set(notes.map(post => post.date.slice(0, 4)))];
  const list = years.map(year => `<h3 class="year">${year}</h3><ul class="posts">${notes.filter(post => post.date.startsWith(year)).map(post => `<li><time datetime="${post.date}">${shortDate(post.date)}</time><span><a href="/writing/${post.slug}">${escape(post.title)}</a>${draft(post)}</span></li>`).join('\n')}</ul>`).join('\n');
  return paper({ title: 'Writing | Rohan Balkondekar', description: 'Essays and notes by Rohan Balkondekar.', path: '/writing', markdown: '/writing.md',
    extraCss: 'main ul{list-style:none;padding:0;margin:0}main ul a{text-decoration:none}main ul a:hover{text-decoration:underline}main time{color:var(--muted);font-size:13px;font-style:italic;white-space:nowrap}main h2{margin:calc(var(--rule)*2) 0 var(--rule)}main h2 small{font-size:14px;color:var(--muted);font-style:italic;margin-left:8px}ul.stories li{display:grid;grid-template-columns:auto 1fr;gap:0 24px}ul.stories li+li{margin-top:var(--rule)}ul.stories .plate{width:126px;height:calc(var(--rule)*3)}ul.stories .plate img{display:block;width:100%;height:100%;object-fit:cover;mix-blend-mode:multiply;opacity:.9;transition:opacity .2s}ul.stories li:hover .plate img{opacity:1}:root[data-theme=dark] ul.stories .plate img{filter:invert(1);mix-blend-mode:screen}ul.stories div>a{font-size:21px}ul.stories small,ul.stories time{display:block}ul.stories small{color:var(--muted);font-size:15px;font-style:italic}h3.year{margin:var(--rule) 0 0}h2+h3.year{margin-top:0}ul.posts li{position:relative}ul.posts time{position:absolute;right:100%;margin-right:30px}ul.posts .more a{position:relative;display:block;width:44px;font:bold 22px/var(--rule) Georgia,serif;color:var(--soft)}ul.posts .more a:hover{color:var(--ink)}ul.posts .more a:after{content:"";position:absolute;inset:0 0 -16px}p.feed{margin-top:calc(var(--rule)*2);font-size:15px}@media(max-width:640px){ul.stories li{gap:0 14px}ul.stories .plate{width:84px;height:calc(var(--rule)*2)}ul.stories div>a{font-size:19px}ul.posts li{display:flex;justify-content:space-between;gap:12px}ul.posts time{position:static;order:2;margin:0}}' + WRITING_FOOTER_CSS,
    // Fetch one extra note to decide whether to show the archive link below the three titles.
    script: `fetch('/founder-notes/api?limit=4').then(r=>r.json()).then(({notes=[]})=>{const esc=t=>t.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');document.getElementById('founder-list').innerHTML=notes.slice(0,3).map(n=>'<li><time datetime="'+n.day+'">'+new Date(n.day+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})+'</time><span><a href="/founder-notes/'+n.day+'">'+esc(n.title)+'</a></span></li>').join('')+(notes.length>3?'<li class="more"><a href="/founder-notes" aria-label="All founder notes" title="All founder notes">…</a></li>':'')}).catch(()=>{})`,
    body: `<main><h1>Writing</h1><p class="muted">Longer thoughts. For the raw stream, see the <a href="/live-log">live log</a>.</p>\n<section id="founder"><h2>Founder notes<small><a href="/founder-notes">one a day, all of them →</a></small></h2><ul class="posts" id="founder-list" style="min-height:calc(var(--rule)*4)"></ul></section>${books.length ? `<h2>Stories &amp; essays<small>read like a book</small></h2>${stories}<h2>Posts</h2>` : ''}${notes.length ? list : '<p class="muted">Nothing published yet.</p>'}<p class="muted feed">New posts arrive by <a href="/writing/feed.xml">RSS</a>.</p></main>`,
    footer: writingFooter() });
}
export function renderPost(post) {
  if (post.book) return renderBook(post);
  const date = `<time datetime="${post.date}">${longDate(post.date)}</time>`;
  const source = post.source ? `<a href="${escape(post.source)}">Originally published on Medium</a>` : '';
  const byline = post.code ? date : `By <a href="/" rel="author">Rohan Balkondekar</a> · ${date}${source ? ' · ' + source : ''}`;
  const credit = post.code && source ? `<p class="muted">${source}</p>` : '';
  const codeStyle = post.code ? `
    article h1{font-size:clamp(26px,8vw,32px)}
    article .muted{font-size:15px;color:var(--soft)}
    article pre{margin-inline:-8px;padding-inline:8px;white-space:pre-wrap;overflow-wrap:anywhere}
    article pre code{font:clamp(12px,3.4vw,14px)/var(--rule) ui-monospace,Menlo,monospace}
  ` : '';
  return paper({ title: `${post.title} | Rohan Balkondekar`, description: post.description, path: `/writing/${post.slug}`, markdown: `/writing/${post.slug}.md`, type: 'article', jsonLd: postJsonLd(post), image: shareImage(post),
    extraCss: 'article img{display:block}article iframe{display:block;width:100%;aspect-ratio:16/9;border:0}' + codeStyle + WRITING_FOOTER_CSS,
    // Pad each image to a whole number of ruled lines so the text after it stays on the lines.
    script: "const snap=i=>{i.style.marginBottom=(28-i.getBoundingClientRect().height%28)%28+'px'};document.querySelectorAll('article img,article iframe').forEach(i=>{i.complete?snap(i):i.addEventListener('load',()=>snap(i))});addEventListener('resize',()=>document.querySelectorAll('article img,article iframe').forEach(snap))",
    body: `<main><article><h1>${escape(post.title)}</h1><p class="muted">${byline}</p>\n${marked.parse(post.body)}${credit}</article><hr><p class="muted"><a href="/writing">← All writing</a></p></main>`,
    footer: writingFooter() });
}
// A post's first picture is its share image; posts without one fall back to the site image.
export const shareImage = post => post.image?.replace(/^\//, `${SITE}/`);
// Plain Markdown versions of the blog, served at /writing.md and /writing/<slug>.md.
export const postMarkdown = post => `# ${post.title}\n\n> Site index: https://rohanbalkondekar.com/llms.txt\n\n${post.date}${post.source ? ` · Originally published on Medium: ${post.source}` : ''}\n\n${post.body.trim().replace(/<figure[^>]*>\s*<img src="([^"]+)" alt="([^"]*)"[^>]*>\s*<figcaption>([\s\S]*?)<\/figcaption>\s*<\/figure>/g, (_m, src, alt, caption) => `![${alt}](${src.startsWith('/') ? `https://rohanbalkondekar.com${src}` : src})\n\n*${caption.replace(/<small>/g, ' ').replace(/<[^>]+>/g, '').trim()}*`)}\n`;
export const indexMarkdown = posts => `# Writing\n\n> Site index: https://rohanbalkondekar.com/llms.txt\n\nEssays and notes by Rohan Balkondekar. Each post is also available as Markdown. Daily founder notes: https://rohanbalkondekar.com/founder-notes.md\n\n${posts.map(post => `- [${post.title}](https://rohanbalkondekar.com/writing/${post.slug}.md) (${post.date})`).join('\n')}\n`;
export const postJsonLd = post => ({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.description || undefined, datePublished: post.date,
  url: `${SITE}/writing/${post.slug}`, author: AUTHOR, encodingFormat: 'text/html', isBasedOn: post.source });
// Atom feed with each post's full text.
export function feed(posts) {
  const entry = post => `<entry><title>${escape(post.title)}</title><link href="${SITE}/writing/${post.slug}"/><id>${SITE}/writing/${post.slug}</id><updated>${post.date}T00:00:00Z</updated>${post.description ? `<summary>${escape(post.description)}</summary>` : ''}<content type="html">${escape(marked.parse(post.body).replace(/(src|href)="\/(?!\/)/g, `$1="${SITE}/`))}</content></entry>`;
  return `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><title>Rohan Balkondekar: Writing</title><link href="${SITE}/writing"/><link rel="self" href="${SITE}/writing/feed.xml"/><id>${SITE}/writing</id><updated>${posts[0]?.date ?? '2026-01-01'}T00:00:00Z</updated><author><name>Rohan Balkondekar</name><uri>${SITE}/</uri></author>\n${posts.map(entry).join('\n')}\n</feed>\n`;
}
