import { names } from "./store.mjs";
import { css } from "./styles.mjs";
import { themeIcon, themeIconCss } from "../lib/theme.mjs";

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
const notes = [
  "I count a video once, on the first day I post it. Each place I share it adds a post. YouTube includes full videos and Shorts. One LinkedIn post was a chart.",
  "The total at the top counts plays on videos in this series. Each platform counts views differently. I leave out impressions, X post views and any count I can’t verify.",
  "Cumulative charts add the reported counts from 10 December through each date. Daily charts show just that day. I leave missing readings out and mark partial days.",
  "Daily views and follows cover my whole account on each platform, including older posts. I use the reporting dates the platforms give me. The Markdown and JSON versions list every platform with new follows, unfollows and the time of each reading.",
  "For net change, I use each platform’s report or subtract yesterday’s follower count from today’s. I skip gaps between readings. Some platforms report new follows but not unfollows, so those are marked “new”.",
  "The same person can watch twice or follow me in several places. Follower totals include subscribers and people who followed me before I started. A new follow can come from any post or from a profile visit.",
];
const signed = (n) => (n > 0 ? "+" + count(n) : count(n));
const range = (xs) =>
  xs[0].day === xs.at(-1).day
    ? date(xs[0].day)
    : date(xs[0].day) + " – " + date(xs.at(-1).day);
const keys = (rows) =>
  Object.keys(names).filter((k) => rows.some((r) => r.network === k));
const platforms = (rows) =>
  new Intl.ListFormat("en").format(keys(rows).map((k) => names[k]));
const sum = (rows, metric) =>
  rows.length ? rows.reduce((n, r) => n + r[metric], 0) : null;

function runningTotals(days, metric) {
  let running = 0;
  return days.map((p) => {
    running += p.value;
    const total = metric === "net" ? signed(running) : count(running);
    return {
      ...p,
      value: running,
      label:
        date(p.day) +
        " · " +
        total +
        " so far · " +
        signed(p.value) +
        " that day",
      detail: p.detail + (p.partial ? " · Partial" : ""),
    };
  });
}

function trends(d) {
  const today = new Date(Date.parse(d.updatedAt) + 8 * 3600000)
    .toISOString()
    .slice(0, 10);
  const rows = [...(d.daily ?? [])].sort((a, b) => a.day.localeCompare(b.day));
  function byDay(metric) {
    const valid = rows.filter((r) => r[metric] != null);
    if (!valid.length) return [];
    const variants = [];
    const name = { views: "views", gained: "new follows", net: "net change" }[
      metric
    ];
    const unit = (label, n) => (n === 1 ? label.replace(/s$/, "") : label);
    for (const key of ["all", ...keys(valid)]) {
      const filtered = valid.filter((r) => key === "all" || r.network === key);
      const accounts = keys(filtered);
      const days = new Map();
      for (const row of filtered) {
        if (!days.has(row.day)) days.set(row.day, []);
        days.get(row.day).push(row);
      }
      const data = [...days].map(([day, points]) => {
        const partial = day === today || points.length < accounts.length;
        const value = sum(points, metric);
        const detail = points
          .map((p) => {
            if (
              metric === "net" &&
              p.lost != null &&
              p.gained != null &&
              key !== "all"
            )
              return count(p.gained) + " gained · " + count(p.lost) + " lost";
            return (
              names[p.network] +
              " " +
              (metric === "net" ? signed(p[metric]) : count(p[metric]))
            );
          })
          .join(" · ");
        const label =
          date(day) +
          " · " +
          (metric === "net" ? signed(value) : count(value)) +
          " " +
          unit(name, value) +
          (partial ? " · Partial" : "");
        return { day, value, label, detail, partial };
      });
      const n = sum(filtered, metric);
      const hasPartial = data.some((p) => p.partial);
      const scope = key === "all" ? platforms(filtered) : names[key];
      const info =
        metric === "views"
          ? "These accounts report plays by day, including older videos. Choose Series total for all measured posts in this series."
          : metric === "net"
            ? "Net change comes from platform reports or the difference between consecutive daily follower counts."
            : "New follows include subscribers. Choose Net change to subtract unfollows where reported.";
      const lastComplete = data.findLastIndex((p) => !p.partial);
      const daily = {
        metric,
        key,
        data,
        selected: lastComplete < 0 ? data.length - 1 : lastComplete,
        name: key === "all" ? "All reporting" : names[key],
        heading:
          (metric === "net" ? signed(n) : count(n)) +
          " " +
          unit(metric === "views" ? "account views" : name, n),
        subtitle: range(filtered) + " · " + scope,
        note: info + (hasPartial ? " Striped bars mark days when some platforms haven’t reported yet." : ""),
      };
      variants.push(
        {
          ...daily,
          data: runningTotals(data, metric),
          selected: data.length - 1,
          cumulative: true,
          period: "cumulative",
          note: info + (hasPartial ? " The dashed line marks days when some platforms haven’t reported yet." : ""),
        },
        { ...daily, period: "daily" },
      );
    }
    return variants;
  }
  const views = byDay("views"),
    follows = byDay("gained"),
    net = byDay("net");
  function cumulative(metric, heading, note, list, suffix) {
    if (!list.length) return [];
    const data = list.map(({ day, value, extra }) => ({
      day,
      value,
      label: date(day) + " · " + count(value) + " " + suffix,
      detail: extra || "",
    }));
    return [
      {
        metric,
        key: "all",
        name: heading,
        heading: count(data.at(-1).value) + " " + suffix,
        subtitle: range(data),
        data,
        note,
        selected: data.length - 1,
        cumulative: true,
      },
    ];
  }
  let n = 0;
  const videos = cumulative(
    "videos",
    "Videos",
    "Counted once, on the first day each video went out.",
    d.releases.map((p) => ({ day: p.day, value: (n += p.count) })),
    "videos published",
  );
  const history = cumulative(
    "history",
    "Series total",
    "These are readings of the series total. Adding a source can increase the total even if nobody watched a new video.",
    d.history.map((p) => ({
      day: p.day,
      value: p.views,
      extra: count(p.covered) + " posts measured",
    })),
    "series views",
  );
  const audience = cumulative(
    "audience",
    "Total followers",
    "Combined account readings include people who followed me before this series.",
    d.audience.map((p) => ({
      day: p.day,
      value: p.followers,
      extra: d.total.accounts + " accounts",
    })),
    "followers",
  );
  return [
    { name: "Video views", series: [...views, ...history] },
    { name: "Videos", series: videos },
    {
      name: "Followers",
      series: [
        ...follows,
        ...net,
        ...(audience[0]?.data.length > 1 || (!follows.length && !net.length)
          ? audience
          : []),
      ],
    },
  ].filter((g) => g.series.length);
}

function graph(s) {
  const data = s.cumulative ? s.data : s.data.slice(-30),
    values = data.map((p) => p.value),
    peak = Math.max(1, ...values);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(peak)) - 1);
  const max = Math.ceil(peak / (2 * step)) * 2 * step;
  const min = Math.min(...values, 0);
  const axis = min < 0 ? [max, 0, min] : [max, max / 2, 0];
  const first = Date.parse(data[0].day),
    span = Date.parse(data.at(-1).day) - first;
  const margin = Math.min(8, Math.max(4, 50 / (1 + span / 86400000)));
  const x = (p) =>
    span
      ? margin + ((100 - 2 * margin) * (Date.parse(p.day) - first)) / span
      : 50;
  const y = (v) => 94 - (82 * (v - min)) / (max - min);
  const selected = s.data[s.selected] ?? data.at(-1);
  const active = data.includes(selected) ? selected : data.at(-1);
  const at = (p) => x(p) + " " + y(p.value);
  const path = (partial) =>
    data
      .map((p, j) =>
        j && !!p.partial === partial ? `L${at(p)}` : `M${at(p)}`,
      )
      .join(" ");
  const ticks = [data[0], data.at(-1)];
  const mid = data.find((p) => Math.abs(x(p) - 50) <= 6);
  if (mid && !ticks.includes(mid)) ticks.push(mid);
  const days = span / 86400000;
  const width = s.cumulative
    ? (100 - 2 * margin) / Math.max(1, days)
    : Math.min(16, 95 / (1 + days));
  return `<div class="headline"><strong>${s.heading}</strong><small>${s.subtitle}</small></div>
 <div class="graph ${s.cumulative ? "cumulative" : "bars"}">
   <div class="axis" aria-hidden="true">${axis.map((v) => `<span style="top:${y(v)}%">${count(v)}</span>`).join("")}</div>
   <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
     ${axis.map((v) => `<path class="grid" d="M0 ${y(v)} H100"/>`).join("")}
     ${s.cumulative ? `<path class="line" d="${path(false)}"/><path class="line partial" d="${path(true)}"/>` : ""}
   </svg>
   ${data.map((p) => `<button type="button" class="point${p.partial ? " partial" : ""}" style="left:${x(p)}%;width:${width}%;--top:${(s.cumulative ? y(p.value) : Math.min(y(0), y(p.value))) / 0.94}%;--height:${Math.abs(y(0) - y(p.value)) / 0.94}%" aria-label="${p.label}" aria-description="${p.detail}" data-detail="${p.detail}" aria-pressed="${p === active}"></button>`).join("")}
   ${data
     .filter((p) => ticks.includes(p))
     .map(
       (p) => `<span class="tick" style="left:${x(p)}%">${date(p.day)}</span>`,
     )
     .join("")}
 </div>
 <div class="readout" aria-live="polite"><output>${active.label}</output><small>${active.detail}</small></div>
 <p class="explain">${s.note}${!s.cumulative && s.data.length > 30 ? " The chart shows the latest 30 readings." : ""}</p>`;
}

const choices = {
  views: "Account views",
  history: "Series total",
  gained: "New follows",
  net: "Net change",
  audience: "Total followers",
};
function chart({ name, series }, i) {
  const modes = [...new Set(series.map((v) => v.metric))];
  const periods = series.some((v) => v.period)
    ? `<div class="period" role="group" aria-label="Chart type">
        <button type="button" data-period="cumulative" aria-pressed="true">Cumulative</button>
        <button type="button" data-period="daily" aria-pressed="false">Daily</button>
      </div>`
    : "";
  return `<section id="plot-${i}" class="plot" aria-label="${name}">
 <div class="filters">${modes.length > 1 ? `<select aria-label="Measure" class="mode">${modes.map((key) => `<option value="${key}">${choices[key]}</option>`).join("")}</select>` : ""}
 ${modes
   .map((key) => {
     const m = series.filter((s) => s.metric === key && s.period !== "daily");
     return m.length > 1
       ? `<select aria-label="Platform" data-for="${key}" ${key === modes[0] ? "" : "hidden"}>${m.map((s) => `<option value="${s.key}">${s.name}</option>`).join("")}</select>`
       : "";
   })
   .join("")}${periods}</div>
 ${series.map((v, j) => `<div class="variant" data-mode="${v.metric}" data-key="${v.key}" data-period="${v.period ?? ""}" ${j ? "hidden" : ""}>${graph(v)}</div>`).join("")}
 </section>`;
}

function growthRows(d) {
  const rows = [...(d.daily ?? [])]
    .filter((p) => p.gained != null || p.net != null || p.lost != null)
    .sort((a, b) => a.day.localeCompare(b.day));
  return keys(rows)
    .map((k) => {
      const group = rows.filter((p) => p.network === k);
      const value = (metric) =>
        sum(
          group.filter((p) => p[metric] != null),
          metric,
        );
      return {
        network: k,
        name: names[k],
        dates: range(group),
        gained: value("gained"),
        lost: value("lost"),
        net: value("net"),
      };
    })
    .sort((a, b) => (b.gained ?? -1) - (a.gained ?? -1));
}

const list = (rows, label) =>
  new Intl.ListFormat("en", { type: label }).format(
    rows.map((r) => names[r.network]),
  );

// Two lists, so each shows only the platforms that report that number.
function platformLists(d, growth) {
  const ranked = (metric) =>
    d.platforms
      .filter((r) => r[metric] != null)
      .sort((a, b) => b[metric] - a[metric]);
  const missing = (metric) => d.platforms.filter((r) => r[metric] == null);
  const views = ranked("views"),
    followers = ranked("followers");
  const change = (network) => {
    const g = growth.find((r) => r.network === network);
    if (g?.net) return signed(g.net);
    return g?.net == null && g?.gained ? `+${count(g.gained)} new` : "";
  };
  const note = (rows, what) =>
    rows.length
      ? `<p class="missing">No ${what} for ${list(rows, "disjunction")} yet.</p>`
      : "";
  const table = (id, title, intro, rows, missed) =>
    `<section id="${id}"><h2>${title}</h2><p>${intro}</p><table><tbody>${rows.join("")}</tbody></table>${missed}</section>`;
  return `<div class="lists">
 ${table(
   "by-views",
   "Views by platform",
   "Plays on videos in this series.",
   views.map(
     (r) =>
       `<tr><th scope="row">${names[r.network]}</th><td class="aside">${r.covered < r.posts ? `${r.covered} of ${r.posts}` : r.posts} posts</td><td>${count(r.views)}</td></tr>`,
   ),
   note(missing("views"), "view count"),
 )}
 ${table(
   "by-followers",
   "Followers by platform",
   "With the change I’ve recorded since 10 December.",
   followers.map(
     (r) =>
       `<tr><th scope="row">${names[r.network]}</th><td class="aside">${change(r.network)}</td><td>${count(r.followers)}</td></tr>`,
   ),
   note(missing("followers"), "follower count"),
 )}
 </div>`;
}

export function page(d) {
  const t = d.total,
    charts = trends(d),
    growth = growthRows(d);
  const withGains = growth.filter((r) => r.gained != null);
  const gains = withGains.length
    ? `<a class="gains" href="#followers">${count(sum(withGains, "gained"))} new on ${withGains.length} ${withGains.length === 1 ? "account" : "accounts"} ↓</a>`
    : "";
  const stat = (value, name, desc) =>
    `<div><dt>${name}</dt><dd>${count(value)}</dd><small>${desc}</small></div>`;
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Video growth · Rohan Balkondekar</title>
    <meta name="description" content="I started posting videos on 10 December 2026. Follow the views, posts and followers as I build VibeGrow in public.">
    <link rel="icon" href="/favicon.svg">
    <link rel="canonical" href="${site}/growth">
    <link rel="alternate" type="text/markdown" href="/growth.md">
    <link rel="alternate" type="application/json" href="/growth/api">
    <script>try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'black'}catch(e){}</script>
    <style>${css}${themeIconCss}</style></head>
    <body><main>
    <header><a class="home" href="/"><img width="37" height="23" alt="" src="/img/mark.svg">Rohan Balkondekar</a><nav aria-label="Main"><a href="/#videos">Videos</a><button class="theme" type="button" aria-label="Switch colour theme: black, paper or blue" title="Black / paper / blue">${themeIcon}</button></nav></header>
    <h1>Building in public.</h1>
    <p class="intro">On 10 December 2026 I started posting a video a day while building VibeGrow. Here’s how it’s going.</p>
    <dl>${stat(t.videos, "Videos", "Original episodes")}${stat(t.posts, "Posts", `${d.platforms.length} platforms`)}${stat(t.views, "Series views", `${t.covered} of ${t.posts} posts measured`)}${stat(t.followers, "Total followers", `${t.accounts} accounts, incl. YouTube${gains}`)}</dl>
    <div class="timeline" id="timeline"><span id="followers"></span><span id="video-views"></span><span id="videos"></span>
      <div class="tabs" aria-label="Pick a metric" role="group">${charts.map((s, i) => `<button type="button" aria-controls="plot-${i}" aria-pressed="${!i}">${s.name}</button>`).join("")}</div>
      ${charts.map(chart).join("")}
    </div>
    ${platformLists(d, growth)}
    <details><summary>How I count these</summary>${notes.map((x) => `<p>${x}</p>`).join("")}</details>
    <footer>
      <p>Series updated <time datetime="${d.updatedAt}">${when(d.updatedAt)} MYT</time>. I refresh the series and daily figures when I check the accounts. This page also checks recent YouTube plays and Bluesky followers on visits, with a 15-minute cache. If a source is unavailable, its last reading stays visible.</p>
      <nav><a href="/founder-notes">Founder notes</a><a href="/growth/api">JSON</a><a href="/growth.md">Markdown</a></nav>
    </footer></main>
    <script>
      const root=document.documentElement,themeButton=document.querySelector('.theme');
      const labelTheme=()=>themeButton.setAttribute('aria-label','Colour theme: '+({light:'paper',dark:'blue'}[root.dataset.theme]||'black')+'. Switch between black, paper and blue');
      labelTheme();
      themeButton.onclick=()=>{
        root.dataset.theme={black:'light',light:'dark'}[root.dataset.theme]||'black';
        try{localStorage.setItem('theme',root.dataset.theme)}catch(e){}
        labelTheme();
      };
      const tabs=Array.from(document.querySelectorAll(".tabs button"));
      function select(tab){
        for(const el of tabs){
          el.setAttribute("aria-pressed",el===tab);
          document.getElementById(el.getAttribute('aria-controls')).hidden=el!==tab;
        }
      }
      for(const tab of tabs)tab.onclick=()=>{
        select(tab);
        history.replaceState(null,'','#'+tab.textContent.toLowerCase().split(' ').join('-'));
      };
      const choose=()=>select(tabs.find(b=>b.textContent.toLowerCase().split(" ").join("-")===location.hash.slice(1))||tabs[0]);
      choose();
      window.addEventListener("hashchange",choose);
      for(const plot of document.querySelectorAll('.plot')){
        const mode=plot.querySelector('.mode');
        const filters=plot.querySelectorAll('select[data-for]');
        const panels=[...plot.querySelectorAll('.variant')];
        const toggle=plot.querySelector('.period');
        const switches=[...plot.querySelectorAll('button[data-period]')];
        let period='cumulative';
        for(const button of switches) button.onclick=()=>{
          period=button.dataset.period;
          for(const option of switches)option.setAttribute('aria-pressed',option===button);
          plot.onchange();
        };
        plot.onchange=()=>{
          const metric=mode?.value||panels[0].dataset.mode;
          let key='all';
          for(const f of filters){
            f.hidden=f.dataset.for!==metric;
            if(!f.hidden)key=f.value;
          }
          if(toggle)toggle.hidden=!panels.some(v=>v.dataset.mode===metric && v.dataset.period);
          for(const panel of panels)panel.hidden=panel.dataset.key!==key||panel.dataset.mode!==metric||(panel.dataset.period && panel.dataset.period!==period);
        };
        plot.onchange();
        for(const panel of panels){
          const points=[...panel.querySelectorAll('.point')];
          for(const [i,pt] of points.entries()){
            pt.onclick=pt.onfocus=pt.onpointerenter=()=>{
              points.forEach(el=>el.setAttribute('aria-pressed',el===pt));
              panel.querySelector('output').textContent=pt.getAttribute('aria-label');
              panel.querySelector('.readout small').textContent=pt.dataset.detail;
            };
            pt.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();points[i+(e.key==='ArrowLeft'?-1:1)]?.focus()}};
          }
        }
      }
    </script></body></html>`;
}

function runningTable(d) {
  const groups = trends(d)
    .flatMap((g) => g.series)
    .filter((s) => s.key === "all" && s.period === "cumulative");
  if (!groups.length) return "";
  const byDate = new Map();
  for (const s of groups)
    for (const p of s.data) {
      if (!byDate.has(p.day)) byDate.set(p.day, {});
      byDate.get(p.day)[s.metric] = count(p.value) + (p.partial ? "*" : "");
    }
  return `## Cumulative growth

Each column adds the reported counts through that date. An asterisk marks a partial day. A dash means no reading for that date.

| Date | Account views | New follows | Net change |
| --- | ---: | ---: | ---: |
${[...byDate]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(
    ([day, r]) =>
      `| ${day} | ${r.views ?? "—"} | ${r.gained ?? "—"} | ${r.net ?? "—"} |`,
  )
  .join("\n")}`;
}

export function markdown(d) {
  const t = d.total;
  return `# Video growth · Rohan Balkondekar

> Site index · [llms.txt](${site}/llms.txt)

[Page](${site}/growth) · [JSON](${site}/growth/api) · Series updated ${d.updatedAt}

Since 10 December 2026, I’ve shared ${t.videos} videos across ${t.posts} posts. ${t.covered} posts have a measured video view count. They add up to ${count(t.views)} plays. ${t.accounts} accounts have ${count(t.followers)} followers and subscribers in total.

${runningTable(d)}

| Platform | Posts | Measured | Video views | Latest views reading (MYT) | Followers | Audience reading (MYT) |
| --- | ---: | ---: | ---: | --- | ---: | --- |
${d.platforms.map((r) => `| ${names[r.network]} | ${r.posts} | ${r.covered} | ${count(r.views)} | ${when(r.viewsAt)} | ${count(r.followers)} | ${when(r.followersAt)} |`).join("\n")}

${
  growthRows(d).length
    ? `## Follower growth

| Platform | Reporting dates | New | Lost | Net |
| --- | --- | ---: | ---: | ---: |
${growthRows(d)
  .map(
    (r) =>
      `| ${r.name} | ${r.dates} | ${count(r.gained)} | ${count(r.lost)} | ${signed(r.net)} |`,
  )
  .join("\n")}`
    : ""
}

${
  d.daily?.length
    ? `## Daily account activity

These are platform reporting dates. A missing figure is unknown. Account views include older uploads.

| Day | Platform | Video views | New | Lost | Net |
| --- | --- | ---: | ---: | ---: | ---: |
${d.daily.map((p) => `| ${p.day} | ${names[p.network]} | ${count(p.views)} | ${count(p.gained)} | ${count(p.lost)} | ${signed(p.net)} |`).join("\n")}`
    : ""
}

## Series totals at each reading

${d.history.map((p) => `- ${p.day} · ${count(p.views)} views on ${p.covered} measured posts`).join("\n")}

## Videos published

${d.releases.map((p) => `- ${p.day} · ${p.count}`).join("\n")}

## Followers at each reading

${d.audience.map((p) => `- ${p.day} · ${count(p.followers)} followers`).join("\n")}

## Method

${notes.join("\n\n")}
`;
}
