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
// visits.js reaches PostHog through this site's own address. A browser signed in to the journal is Rohan's own and gets no way through, so its session never leaves.
const visits = [
  { source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
  { source: "/ingest/array/:path*", destination: "https://us-assets.i.posthog.com/array/:path*" },
  { source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*" },
].map(rule => ({ ...rule, missing: [{ type: "cookie" as const, key: "__Host-log-session" }] }));
// ?me=1 on any page leaves that browser out of the visits and ?me=0 counts it again. Later visits renew it, since browsers drop a cookie after 400 days.
const me = [
  { has: [{ type: "query" as const, key: "me", value: "1" }], days: 400 },
  { has: [{ type: "query" as const, key: "me", value: "0" }], days: 0 },
  { has: [{ type: "cookie" as const, key: "me" }], missing: [{ type: "query" as const, key: "me" }], days: 400 },
].map(({ days, ...when }) => ({ source: "/:path*", ...when, headers: [{ key: "set-cookie", value: `me=1; Path=/; Max-Age=${days * 86400}; Secure; SameSite=Lax` }] }));
const config: NextConfig = {
  skipTrailingSlashRedirect: true, // PostHog's addresses end in a slash, every other one still loses it below
  async redirects() {
    return [{ source: "/:path((?!ingest/)[\\w.-].*)/", destination: "/:path", permanent: true }, ...["/blog", "/blogs"].flatMap(old => [{ source: old, destination: "/writing", permanent: true }, { source: `${old}/:path*`, destination: "/writing/:path*", permanent: true }]), { source: "/blog.md", destination: "/writing.md", permanent: true }, { source: "/livelog", destination: "/live-log", permanent: true }];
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
      ...me,
      // Markdown files point search engines at the HTML page.
      { source: "/index.md", headers: [{ key: "link", value: `<${site}/>; rel="canonical"` }] },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: pages.map(({ html, md }) => ({ source: html, has: wantsMarkdown, destination: md })),
      afterFiles: [{ source: "/", destination: "/index.html" }, ...visits],
      fallback: [],
    };
  },
};
export default config;
