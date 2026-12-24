// The homepage theme icon, shared with the pages rendered from code. index.html is static and keeps its own copy;
// tests/theme.test.mjs fails if the two drift apart.
export const themeIcon = `<svg viewBox="0 0 20 20" aria-hidden="true"><g class="icon"><mask id="shade" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20"><path fill="#fff" d="M0 0h20v20H0z"/><circle class="shade" cx="17.4" cy="10" r="7.4" fill="#000"/></mask><g mask="url(#shade)"><circle class="disc" cx="10" cy="10" r="9"/></g><circle class="ring" cx="10" cy="10" r="8.25"/></g></svg>`;
export const themeIconCss = `.theme svg * { transform-origin: 10px 10px; }
.theme .ring { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-dasharray: 6.48 0 6.48 0 6.48 0 6.48 0 6.48 0 6.48 0 6.48 0 6.48 0; stroke-dashoffset: -3.24; }
.theme .shade { scale: 30; }
:root[data-theme="light"] .theme .disc { scale: .48; }
:root[data-theme="light"] .theme .ring { stroke-linecap: butt; scale: .95; stroke-width: 2.4; stroke-dasharray: 1.9 4.58 1.9 4.58 1.9 4.58 1.9 4.58 1.9 4.58 1.9 4.58 1.9 4.58 1.9 4.58; stroke-dashoffset: -5.53; }
:root[data-theme="light"] .theme .shade { translate: 7px 0; scale: 4; }
:root[data-theme="dark"] .theme .icon { rotate: -40deg; }
:root[data-theme="dark"] .theme .ring { stroke-linecap: butt; scale: .8; stroke-dasharray: 1.3 0 1.3 0 1.3 0 1.3 0 1.3 0 1.3 0 1.3 0 1.3 41.44; stroke-dashoffset: -20.72; }
:root[data-theme="dark"] .theme .shade { translate: -4.4px 0; scale: 1; }
@media (prefers-reduced-motion: no-preference) {
  .theme :is(.icon, .disc, .ring, .shade) { transition: .42s cubic-bezier(.3, .2, .2, 1); transition-property: rotate, scale, translate, stroke-width, stroke-dasharray, stroke-dashoffset; }
  .theme .disc { transition-duration: .26s; }
  .theme .ring { transition-duration: .42s, .2s, .42s, .42s, .42s, .42s; }
  :root[data-theme="dark"] .theme .ring { transition-duration: .2s; }
  /* the shadow grows late, so its edge straightens evenly */
  :root:not([data-theme="light"], [data-theme="dark"]) .theme .shade { transition-timing-function: cubic-bezier(.3, .2, .2, 1), cubic-bezier(.8, 0, .9, .3), cubic-bezier(.3, .2, .2, 1); }
  .theme svg { transition: scale .12s ease-out; }
  .theme:active svg { scale: .9; }
}`;
// Pages with a single dark theme set data-night to the visitor's own dark choice, so the icon matches the homepage.
export const nightIconCss = themeIconCss.replaceAll('[data-theme="dark"]', '[data-theme="dark"]:not([data-night="black"])');
