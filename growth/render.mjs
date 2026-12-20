import { names } from "./store.mjs";
import { css } from "./styles.mjs";

const site = "https://rohanbalkondekar.com";
const count = (n) => (n == null ? "—" : n.toLocaleString("en-US"));
const short = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const local = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kuala_Lumpur",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const date = (d) => short.format(new Date(d));
const when = (t) => (t ? local.format(new Date(t)) : "—");
const reading = (n, t) =>
  `${count(n)}${t ? `<time datetime="${t}">${when(t)}</time>` : ""}`;
const notes = [
  "I count each video once, on the day I first posted it. Sharing it on another platform adds a post. YouTube includes full videos and Shorts. One LinkedIn post was a chart.",
  "Views are plays reported by YouTube, Instagram, TikTok, Facebook, LinkedIn and X. Each platform counts differently. I leave out impressions, X post views and any count I can’t verify.",
  "The same person can watch twice or follow me on several platforms. Follower totals include YouTube subscribers and people who followed me before I started the series.",
  "Each point uses the latest readings available that day. A new source can increase the total. A dash means I don’t have a reading. All times are in Kuala Lumpur.",
];

function series(d) {
  let n = 0;
  return [
    {
      name: "Video views",
      note: "Some of the increase comes from measuring more posts.",
      data: d.history.map((p) => [
        p.day,
        p.views,
        `${count(p.covered)} posts measured`,
      ]),
    },
    {
      name: "Videos",
      note: "Counted once, on the first day each video went out.",
      data: d.releases.map((p) => [p.day, (n += p.count), "videos published"]),
    },
    {
      name: "Followers",
      note:
        d.audience.length < 2
          ? "This is the first reading across these accounts. I’ll show the change once I have a second date."
          : "Latest known counts for the same accounts on each date.",
      data: d.audience.map((p) => [
        p.day,
        p.followers,
        `${d.total.accounts} accounts`,
      ]),
    },
  ].filter((s) => s.data.length);
}

function chart({ name, note, data }, i) {
  const subset = data.slice(-30);
  const peak = Math.max(...subset.map((p) => p[1]), 1);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(peak)) - 1);
  const max = Math.ceil(peak / (2 * step)) * 2 * step;
  const label = ([day, n, more]) =>
    `${date(day)} · ${count(n)}${i === 0 ? " views" : i === 2 ? " followers" : ""} · ${more}`;
  const first = Date.parse(subset[0][0]),
    last = Date.parse(subset.at(-1)[0]);
  const pos = (d) =>
    first === last ? 50 : 5 + (90 * (Date.parse(d) - first)) / (last - first);
  const y = (n) => 94 - (n / max) * 82;
  const path = subset
    .map(([d, n], j) => `${j ? "L" : "M"}${pos(d)} ${y(n)}`)
    .join(" ");
  const lastLabel = label(subset.at(-1)).replace(
    " · videos published",
    " videos published",
  );
  return `<section id="plot-${i}" class="plot" aria-label="${name}">
    <output aria-live="polite">${lastLabel}</output>
    <div class="graph">
      <div class="axis" aria-hidden="true"><span>${count(max)}</span><span>${count(max / 2)}</span><span>0</span></div>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${[12, 53, 94].map((y) => `<path class="grid" d="M0 ${y} H100"/>`).join("")}
        <path class="area" d="${path} L${pos(subset.at(-1)[0])} 94 H${pos(subset[0][0])} Z"/>
        <path class="line" d="${path}"/>
      </svg>
      ${subset.map(([day, n, more], j) => `<button type="button" class="point" style="left:${pos(day)}%;top:${y(n)}%" aria-label="${label([day, n, more]).replace(" · videos published", " videos published")}" aria-pressed="${j === subset.length - 1}"></button>`).join("")}
      ${subset.map(([d], j) => (j === 0 || j === subset.length - 1 || subset.length <= 5 || j === Math.floor(subset.length / 2) ? `<span class="tick" style="left:${pos(d)}%">${date(d)}</span>` : "")).join("")}
    </div>
    <p class="explain">${note}</p>
  </section>`;
}

export function page(d) {
  const t = d.total,
    charts = series(d);
  const stat = (value, name, desc) =>
    `<div><dt>${name}</dt><dd>${count(value)}</dd><small>${desc}</small></div>`;
  const rows = [...d.platforms].sort(
    (a, b) => (b.views ?? -1) - (a.views ?? -1),
  );
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Video growth · Rohan Balkondekar</title>
    <meta name="description" content="I started posting videos on 10 December 2026. Follow the views, posts and followers as I build VibeGrow in public.">
    <link rel="icon" href="/favicon.svg">
    <link rel="canonical" href="${site}/growth">
    <link rel="alternate" type="text/markdown" href="/growth.md">
    <link rel="alternate" type="application/json" href="/growth/api">
    <style>${css}</style></head>
    <body><main>
    <header><a class="home" href="/"><img width="37" height="23" alt="" src="/img/mark.svg">Rohan Balkondekar</a><a href="/#videos">Videos ↗</a></header>
    <p class="kicker">Since 10 December 2026</p>
    <h1>Building in <span>public.</span></h1>
    <p class="intro">I started posting a video a day while building VibeGrow. Here’s how it’s going.</p>
    <dl>${stat(t.videos, "Videos", "Original episodes")}${stat(t.posts, "Posts", `${d.platforms.length} platforms`)}${stat(t.views, "Video views", `${t.covered} of ${t.posts} posts measured`)}${stat(t.followers, "Followers", `${t.accounts} accounts, incl. YouTube`)}</dl>
    <div class="timeline">
      <div class="tabs" aria-label="Pick a metric" role="group">${charts.map((s, i) => `<button type="button" aria-controls="plot-${i}" aria-pressed="${!i}">${s.name}</button>`).join("")}</div>
      ${charts.map(chart).join("")}
    </div>
    <section><h2>By platform</h2>
      <p>Latest readings in Kuala Lumpur time. A dash means no reading.</p>
      <table><thead><tr><th>Platform</th><th>Posts</th><th>Video views</th><th>Followers</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><th scope="row">${names[r.network]}<small>${r.covered ? `${r.covered} of ${r.posts} measured` : "No play count"}</small></th><td>${r.posts}</td><td>${reading(r.views, r.viewsAt)}</td><td>${reading(r.followers, r.followersAt)}</td></tr>`).join("")}</tbody></table>
    </section>
    <details><summary>How I count these</summary>${notes.map((x) => `<p>${x}</p>`).join("")}</details>
    <footer>
      <p>Series updated <time datetime="${d.updatedAt}">${when(d.updatedAt)} MYT</time>. The series updates when I refresh my release stats. This page also checks recent YouTube plays and Bluesky followers on visits, with a 15-minute cache. If a source is unavailable, its last reading stays visible.</p>
      <nav><a href="/founder-notes">Founder notes</a><a href="/growth/api">JSON</a><a href="/growth.md">Markdown</a></nav>
    </footer></main>
    <script>
      const tabs=Array.from(document.querySelectorAll(".tabs button"));
      function select(tab){
        for(const el of tabs){
          el.setAttribute("aria-pressed",el===tab);
          document.getElementById(el.getAttribute('aria-controls')).hidden=el!==tab;
        }
      }
      for(const tab of tabs)tab.onclick=()=>select(tab);
      select(tabs[0]);
      for(const plot of document.querySelectorAll('.plot')){
        const points=[...plot.querySelectorAll('.point')];
        for(const [i,pt] of points.entries()){
          pt.onclick=pt.onfocus=pt.onpointerenter=()=>{
            points.forEach(el=>el.setAttribute('aria-pressed',el===pt));
            plot.querySelector('output').textContent=pt.getAttribute('aria-label');
          };
          pt.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();points[i+(e.key==='ArrowLeft'?-1:1)]?.focus()}};
        }
      }
    </script></body></html>`;
}

export function markdown(d) {
  const t = d.total;
  return `# Video growth · Rohan Balkondekar

> Site index · [llms.txt](${site}/llms.txt)

[Page](${site}/growth) · [JSON](${site}/growth/api) · Series updated ${d.updatedAt}

Since 10 December 2026, I’ve shared ${t.videos} videos across ${t.posts} posts. ${t.covered} posts have a measured video view count. They add up to ${count(t.views)} plays. ${t.accounts} accounts have ${count(t.followers)} followers and subscribers in total.

| Platform | Posts | Measured | Video views | Latest views reading (MYT) | Followers | Audience reading (MYT) |
| --- | ---: | ---: | ---: | --- | ---: | --- |
${d.platforms.map((r) => `| ${names[r.network]} | ${r.posts} | ${r.covered} | ${count(r.views)} | ${when(r.viewsAt)} | ${count(r.followers)} | ${when(r.followersAt)} |`).join("\n")}

${series(d)
  .map(
    (s) =>
      `## ${s.name}\n\n${s.data.map(([day, n, label]) => `- ${day} · ${count(n)} · ${label}`).join("\n")}`,
  )
  .join("\n\n")}

## Method

${notes.join("\n\n")}
`;
}
