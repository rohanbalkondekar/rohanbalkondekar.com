import { nightIconCss, themeIcon } from '../lib/theme.mjs';
export const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .3 0 0 0 0 .2 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
// Torn-paper edges: the sheet is cut out with SVG masks. A fixed seed keeps the tear identical on every render.
const rand = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(11);
const svg = (w, h, d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><path d='${d}'/></svg>`)}")`;
const walk = (from, to, step, lo, hi, jitter, point) => { let out = '', v = (lo + hi) / 2; for (let at = from; at <= to; at += step * (.5 + rand())) { v = Math.min(hi, Math.max(lo, v + (rand() - .5) * jitter)); out += point(at, v); } return out; };
const tornBottom = svg(1200, 24, `M0 0H1200V12${walk(0, 1200, 9, 5, 23, 9, (x, y) => `L${(1200 - x).toFixed(0)} ${y.toFixed(1)}`)}L0 12Z`);
const deckle = side => svg(6, 2400, `M${side ? 0 : 6} 0${walk(0, 2400, 12, 0, 3.2, 1.6, (y, x) => `L${(side ? 6 - x : x).toFixed(1)} ${y.toFixed(0)}`)}L${side ? 0 : 6} 2400Z`);
const mask = `${tornBottom} left bottom/100% 24px no-repeat,${deckle(0)} left top/6px calc(100% - 24px) no-repeat,${deckle(1)} right top/6px calc(100% - 24px) no-repeat,linear-gradient(#000,#000) 6px 0/calc(100% - 12px) calc(100% - 24px) no-repeat`;
// Light and dark themes. The head script picks the saved choice, else dark, before first paint.
// The homepage has two dark themes, blue and black. These pages have one, and keep the visitor's choice for the homepage.
export const THEME_HEAD = `<script>try{var t=localStorage.getItem('theme')||'dark',d=document.documentElement.dataset;d.night=t==='light'?'dark':t;d.theme=t==='light'?t:'dark'}catch(e){}</script><style>${nightIconCss}.theme svg{display:block;width:18px;height:18px;fill:currentColor}</style>`;
export const THEME_TOGGLE = `<button class="theme" type="button" aria-label="Switch between light and dark" title="Light / dark" onclick="event.stopPropagation();var d=document.documentElement,t=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=t;try{localStorage.setItem('theme',t==='light'?t:d.dataset.night||t)}catch(e){}">${themeIcon}</button>`;
// Every vertical size is a multiple of the 28px rule so text sits on the lines.
const css = `:root{color-scheme:light;--rule:28px;--margin:128px;--hole:11px;--hole-x:22px;--desk:#e8e2d4;--paper:#fdfaf2;--ink:#2b2722;--muted:#8a8175;--soft:#5d564c;--line:rgba(70,110,160,.16);--red:rgba(196,72,64,.42);--shadow:rgba(60,45,20,.14);--ring:rgba(60,45,20,.32)}
:root[data-theme=dark]{color-scheme:dark;--desk:#100f0d;--paper:#23211c;--ink:#e4ddcd;--muted:#978e7d;--soft:#bdb4a2;--line:rgba(150,180,220,.085);--red:rgba(224,112,100,.3);--shadow:rgba(0,0,0,.55);--ring:rgba(0,0,0,.7)}
*{box-sizing:border-box}html{background:var(--desk) ${grain}}body{margin:0;padding:calc(var(--rule)*1.5) 16px calc(var(--rule)*2.5);color:var(--ink);font:18px/var(--rule) "Iowan Old Style","Charter","Georgia",serif;-webkit-font-smoothing:antialiased}
.sheet{max-width:880px;margin:0 auto;filter:drop-shadow(0 1px 1px var(--shadow)) drop-shadow(0 16px 30px var(--shadow))}
.page{position:relative;min-height:calc(100vh - var(--rule)*4);padding:calc(var(--rule)*2) 64px calc(var(--rule)*4) var(--margin);background:${grain},linear-gradient(90deg,transparent calc(var(--margin) - 18px),var(--red) calc(var(--margin) - 18px),var(--red) calc(var(--margin) - 17px),transparent calc(var(--margin) - 17px)),repeating-linear-gradient(transparent 0 calc(var(--rule) - 1px),var(--line) calc(var(--rule) - 1px) var(--rule)),var(--paper);-webkit-mask:${mask};mask:${mask}}
.page:after{content:'';position:absolute;left:var(--hole-x);top:0;bottom:0;width:calc(var(--hole)*2 + 4px);pointer-events:none;background:radial-gradient(circle,var(--desk) 0 var(--hole),var(--ring) calc(var(--hole) + .5px) calc(var(--hole) + 1.5px),transparent calc(var(--hole) + 2px)) 0 calc(var(--rule)*2.5)/100% calc(var(--rule)*6) repeat-y}
a{color:inherit;text-underline-offset:4px;text-decoration-color:color-mix(in srgb,currentColor 30%,transparent)}a:hover{text-decoration-color:currentColor}
header{display:grid;grid-template-columns:1fr auto auto;align-items:center;column-gap:16px;margin-bottom:calc(var(--rule)*2);font-size:15px;color:var(--muted)}
header .title{display:inline-flex;align-items:center;justify-self:start;min-width:0;overflow-wrap:anywhere;gap:10px;color:var(--ink);font-size:19px;text-decoration:none;font-style:italic}
header .title img{flex:none;width:36px;height:auto}
:is(.title,.wf-mark) .mark-dark,:root[data-theme=dark] :is(.title,.wf-mark) .mark-light{display:none}
:root[data-theme=dark] :is(.title,.wf-mark) .mark-dark{display:block}
header nav{display:flex;flex-wrap:wrap;column-gap:16px}
header nav a{white-space:nowrap}
nav a{text-decoration:none}nav a:hover{text-decoration:underline}nav a[aria-current]{color:var(--ink)}
button.theme{padding:0;border:0;background:none;color:inherit;font:inherit;line-height:1;cursor:pointer}button.theme:hover{color:var(--ink)}
.muted{color:var(--muted)}h1,h2,h3{font-weight:normal;margin:0}h1{font-size:32px;line-height:calc(var(--rule)*2)}h2{font-size:22px;line-height:var(--rule);margin-top:var(--rule)}h3{font-size:17px;font-style:italic;color:var(--muted);margin-top:var(--rule)}p,ul,ol,blockquote,pre{margin:0 0 var(--rule)}ul,ol{padding-left:22px}pre{background:rgba(120,100,60,.08);padding:0 12px;line-height:var(--rule);overflow:auto;font-size:14px}code{font-size:.85em}blockquote{padding-left:16px;border-left:2px solid rgba(120,100,60,.3);color:var(--soft);font-style:italic}img{max-width:100%}hr{border:0;height:var(--rule);margin:0 0 var(--rule)}main{overflow-wrap:break-word}main article{max-width:660px}
::selection{background:rgba(255,214,90,.5)}:root[data-theme=dark] ::selection{background:rgba(255,214,90,.28)}
@media(max-width:640px){:root{--margin:46px;--hole:7px;--hole-x:5px}body{padding:var(--rule) 8px calc(var(--rule)*2);font-size:17px}.page{padding-right:22px;padding-top:var(--rule)}}
@media(max-width:720px){
  /* Two 44px tap rows plus 24px leave the next heading on the fourth rule. */
  header{grid-template-columns:minmax(0,1fr) auto;column-gap:4px;margin-bottom:24px;color:var(--soft)}
  header .title{font-size:clamp(17px,5vw,19px);min-height:44px}
  header nav{grid-column:1/-1;grid-row:2;column-gap:clamp(16px,6vw,30px)}
  header nav a{display:flex;align-items:center;min-height:44px}
  header button.theme{grid-column:2;grid-row:1;width:44px;height:44px;margin-right:-12px;font-size:21px}
}`;
// Head tags that help crawlers and agents: Open Graph, structured data, and the Markdown and feed versions.
export const SITE = 'https://rohanbalkondekar.com';
export const SITE_IMAGE = `${SITE}/og-v4.png`;
export const AUTHOR = { '@type': 'Person', '@id': `${SITE}/#person`, name: 'Rohan Balkondekar', url: `${SITE}/` };
export function headMeta({ title, description = '', url, type = 'website', markdown, jsonLd, image = SITE_IMAGE }) {
  return [`<meta property="og:type" content="${type}">`, `<meta property="og:title" content="${escape(title)}">`, `<meta property="og:description" content="${escape(description)}">`,
    `<meta property="og:url" content="${escape(url)}">`, `<meta property="og:image" content="${escape(image)}">`, '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:image" content="${escape(image)}">`,
    markdown && `<link rel="alternate" type="text/markdown" href="${escape(markdown)}">`, `<link rel="alternate" type="application/atom+xml" title="Rohan Balkondekar: Writing" href="/writing/feed.xml">`,
    jsonLd && `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`].filter(Boolean).join('\n');
}
export const WRITING_FOOTER_CSS = `
body:has(> .writing-footer){padding-bottom:0}
.writing-footer{position:relative;margin:calc(var(--rule)*3) -16px 0;padding:0}
.wf-top{position:relative;z-index:2;max-width:880px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:56px;row-gap:var(--rule);padding:0 64px 0 var(--margin)}
.wf-brand{grid-column:1;grid-row:1}
.wf-mark{display:inline-flex;align-items:center;gap:10px;color:var(--ink);font-size:19px;line-height:var(--rule);font-style:italic;text-decoration:none}
.wf-mark:hover{text-decoration:none;opacity:.85}
.wf-mark img{display:block;width:30px;height:19px}
.wf-line{margin:calc(var(--rule)/2) 0 0;font-size:15.5px;line-height:var(--rule);color:var(--soft);max-width:30ch}
.wf-copy{grid-column:1;grid-row:2;align-self:end;margin:0;font-size:12.5px;line-height:var(--rule);color:var(--muted);letter-spacing:.02em}
.wf-cols{grid-column:2;grid-row:1 / span 2;display:grid;grid-template-columns:repeat(3,auto);gap:0 48px}
.wf-cols h3{margin:0 0 calc(var(--rule)/4);font-size:12px;line-height:var(--rule);font-style:normal;font-weight:normal;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.wf-cols ul{list-style:none;margin:0;padding:0}
.wf-cols li{margin:0;line-height:var(--rule)}
.wf-cols a{margin-left:0;font-size:15px;color:var(--soft);text-decoration:none;transition:color .15s ease}
.wf-cols a:hover{color:var(--ink);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.wf-sea{display:block;width:100%;height:360px;margin-top:0;-webkit-tap-highlight-color:transparent}
@media(max-width:820px){
  .wf-top{grid-template-columns:1fr;grid-template-rows:auto auto auto;padding:0 22px 0 var(--margin)}
  .wf-cols{grid-column:1;grid-row:2;gap:0 32px;justify-content:start}
  .wf-copy{grid-column:1;grid-row:3;align-self:start}
}
@media(max-width:640px){
  .writing-footer{margin:calc(var(--rule)*2) -8px 0}
  .wf-top{padding:0 22px 0 calc(var(--margin) + 8px)}
  .wf-cols{grid-template-columns:repeat(3,minmax(0,1fr));gap:0 16px}
  .wf-sea{height:250px}
}
`;
export function writingFooter() {
  const year = new Date().getFullYear();
  return `<footer class="writing-footer" id="footer">
<div class="wf-top">
<div class="wf-brand"><a class="wf-mark" href="/"><img class="mark-light" src="/img/mark-light.svg?v=fan" alt="" width="30" height="19"><img class="mark-dark" src="/img/mark.svg?v=fan" alt="" width="30" height="19">Rohan Balkondekar</a><p class="wf-line">I build agents that run companies.</p></div>
<nav class="wf-cols" aria-label="Footer navigation">
<div><h3>Writing</h3><ul><li><a href="/writing">All posts</a></li><li><a href="/writing/feed.xml">RSS</a></li></ul></div>
<div><h3>Site</h3><ul><li><a href="/">Home</a></li><li><a href="/agent-log">Agent log</a></li><li><a href="/rejections">Rejections</a></li></ul></div>
<div><h3>Elsewhere</h3><ul><li><a href="https://github.com/rohanbalkondekar" target="_blank" rel="noopener noreferrer">GitHub</a></li><li><a href="https://x.com/rohanbalkonde" target="_blank" rel="noopener noreferrer">X</a></li><li><a href="https://www.linkedin.com/in/rohanbalkondekar/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li><li><a href="https://www.instagram.com/rohanbalkondekar/" target="_blank" rel="noopener noreferrer">Instagram</a></li></ul></div>
</nav>
<p class="wf-copy">&copy; ${year} Rohan Balkondekar</p>
</div>
<canvas class="wf-sea" role="img" aria-label="A peacock dancing by the sea, drawn in type"></canvas>
<script src="/peacock.js" defer></script>
</footer>`;
}
export function paper({ title, description = '', path, canonical = `https://rohanbalkondekar.com${path}`, body, footer = '', extraCss = '', script = '', markdown, type, jsonLd, image, noindex, aside = '', wrapSheet = true }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(canonical)}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
${headMeta({ title, description, url: `${SITE}${path}`, type, markdown, jsonLd, image })}
<link rel="icon" href="/favicon.svg?v=fan" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?v=fan" sizes="48x48">
<link rel="icon" href="/favicon-96.png?v=fan" type="image/png" sizes="96x96">
<link rel="icon" href="/favicon-192.png?v=fan" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=fan" sizes="180x180">
${THEME_HEAD}
<style>${css}${extraCss}</style>
</head>
<body>${markdown ? `\n<script>if(location.hash.endsWith('.md'))location.replace('${escape(markdown)}')</script>` : ''}${aside}
${wrapSheet ? '<div class="sheet"><div class="page">' : ''}
<header><a class="title" href="/"><img class="mark-light" src="/img/mark-light.svg?v=fan" alt="" width="36" height="22"><img class="mark-dark" src="/img/mark.svg?v=fan" alt="" width="36" height="22">Rohan Balkondekar</a><nav aria-label="Main">${[['/writing', 'Writing'], ['/live-log', 'Live log'], ['/agent-log', 'Agent log']].map(([href, label]) => `<a href="${href}"${String(path).startsWith(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>${THEME_TOGGLE}</header>
${body}
${wrapSheet ? '</div></div>' : ''}${footer ? `\n${footer}` : ''}${script ? `\n<script>${script}</script>` : ''}
<script defer src="/_vercel/insights/script.js"></script>
<script defer src="/visits.js"></script>
</body>
</html>
`;
}
