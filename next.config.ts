import type { NextConfig } from "next";
const site = "https://rohanbalkondekar.com";
// Agents that send `Accept: text/markdown` get the Markdown version at the same URL.
const wantsMarkdown = [{ type: "header" as const, key: "accept", value: "(.*)text/markdown(.*)" }];
// HTML page → its Markdown version. Slugs are lowercase words, so .md, .xml and other files never match.
const pages = [
  { html: "/sale", md: "/sale.md" },
  { html: "/", md: "/index.md" },
  { html: "/writing", md: "/writing.md" },
  { html: "/writing/:slug([a-z0-9-]+)", md: "/writing/:slug.md" },
  { html: "/live-log", md: "/live-log.md" },
  { html: "/night-log", md: "/night-log.md" },
  { html: "/founder-notes", md: "/founder-notes.md" },
  { html: "/growth", md: "/growth.md" },
  { html: "/founder-notes/:day(\\d{4}-\\d{2}-\\d{2})", md: "/founder-notes/:day.md" },
  { html: "/agent-log", md: "/agent-log.md" },
  { html: "/rejections", md: "/rejections.md" },
];
const config: NextConfig = {
  async redirects() {
    return [...["/blog", "/blogs"].flatMap(old => [{ source: old, destination: "/writing", permanent: true }, { source: `${old}/:path*`, destination: "/writing/:path*", permanent: true }]), { source: "/blog.md", destination: "/writing.md", permanent: true }, { source: "/livelog", destination: "/live-log", permanent: true }];
  },
  async headers() {
    return [
      // Each page advertises its Markdown version and the site index; Vary keeps HTML and Markdown cached separately.
      ...pages.map(({ html, md }) => ({ source: html, headers: [
        { key: "vary", value: "Accept" },
        { key: "link", value: `<${site}${md}>; rel="alternate"; type="text/markdown", <${site}/llms.txt>; rel="describedby"` },
      ] })),
      // Lets the worker in /workout/ also open /workout itself, and keeps browsers from holding on to an old one.
      { source: "/workout/sw.js", headers: [{ key: "service-worker-allowed", value: "/workout" }, { key: "cache-control", value: "no-cache" }] },
      // Markdown files point search engines at the HTML page.
      { source: "/index.md", headers: [{ key: "link", value: `<${site}/>; rel="canonical"` }] },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: pages.map(({ html, md }) => ({ source: html, has: wantsMarkdown, destination: md })),
      afterFiles: [{ source: "/", destination: "/index.html" }],
      fallback: [],
    };
  },
};
export default config;
