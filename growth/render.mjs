import { names, groupNames } from "./store.mjs";
import { css } from "./styles.mjs";
import { themeIcon, themeIconCss } from "../lib/theme.mjs";

const site = "https://rohanbalkondekar.com";
const count = (n) => (n == null ? "—" : n.toLocaleString("en-US"));
const signed = (n) => (n > 0 ? "+" + count(n) : count(n));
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
const readingDay = (t) => date(Date.parse(t) + 8 * 3600000);
const list = (keys) =>
  new Intl.ListFormat("en").format(keys.map((k) => names[k]));
const intro =
  "On 10 December 2026 I started posting a video a day while building VibeGrow. Here’s how it’s going.";

// Snapshots saved before the account-wide readings existed fall back to views on the series.
function reach(d) {
  const platforms =
    d.views?.platforms ??
    d.platforms
      .filter((r) => r.views != null)
      .map((r) => ({
        network: r.network,
        kind: "views",
        views: r.views,
        through: r.viewsAt.slice(0, 10),
      }));
  const ranked = [...platforms].sort((a, b) => b.views - a.views);
  const dated = ranked.filter((r) => r.days);
  const byDay = new Map();
  for (const r of dated)
    for (const p of r.days) {
      if (!byDay.has(p.day)) byDay.set(p.day, []);
      byDay.get(p.day).push({ network: r.network, views: p.views });
    }
  let total = 0;
  const days = [...byDay]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, parts]) => {
      const views = parts.reduce((n, p) => n + p.views, 0);
      return { day, views, parts, total: (total += views) };
    });
  return {
    ranked,
    days,
    dated: dated.map((r) => r.network),
    undated: ranked.filter((r) => !r.days).map((r) => r.network),
    impressions: ranked
      .filter((r) => r.kind === "impressions")
      .map((r) => r.network),
  };
}

function notes(v) {
  return [
    v.dated.length
      ? "For the creator channels, I count each day from 10 December through the last full day the platform reports. This includes views on older posts."
      : "The total covers the daily videos.",
    v.impressions.length
      ? `${list(v.impressions)} count impressions, the times a post was shown. The others count views.`
      : "",
    v.dated.length && v.undated.length
      ? `${list(v.undated)} show views on the posts I could measure since 10 December.`
      : "",
    "The same person can be counted more than once. Follower totals include people who followed me before I started.",
  ].filter(Boolean);
}

function growthRows(d) {
  const sum = (rows, metric) => {
    const known = rows.filter((r) => r[metric] != null);
    return known.length ? known.reduce((n, r) => n + r[metric], 0) : null;
  };
  return Object.keys(names).flatMap((network) => {
    const rows = (d.daily ?? [])
      .filter(
        (r) =>
          r.network === network &&
          (r.gained != null || r.lost != null || r.net != null),
      )
      .sort((a, b) => a.day.localeCompare(b.day));
    if (!rows.length) return [];
    return {
      network,
      dates: date(rows[0].day) + " – " + date(rows.at(-1).day),
      gained: sum(rows, "gained"),
      lost: sum(rows, "lost"),
      net: sum(rows, "net"),
    };
  });
}

function chart(v) {
  if (v.days.length < 2) return "";
  const peak = Math.max(1, v.days.at(-1).total);
  const power = 10 ** Math.floor(Math.log10(peak));
  const step = [0.2, 0.5, 1, 2, 5]
    .map((n) => n * power)
    .find((n) => peak / n <= 4);
  const max = Math.ceil(peak / step) * step;
  const axis = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const first = Date.parse(v.days[0].day),
    span = Date.parse(v.days.at(-1).day) - first;
  const x = (day) => (100 * (Date.parse(day) - first)) / span;
  const y = (n) => 100 - (100 * n) / max;
  const line = v.days.map((p) => x(p.day) + " " + y(p.total)).join(" L");
  const ticks = [
    v.days[0],
    v.days[Math.floor((v.days.length - 1) / 2)],
    v.days.at(-1),
  ];
  const compact = new Intl.NumberFormat("en", { notation: "compact" });
  const note = [
    v.undated.length ? `Excludes ${list(v.undated)}.` : "",
    v.days.at(-1).parts.length < v.dated.length
      ? `${date(v.days.at(-1).day)} is partial.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `<figure>
   <div class="graph">
     ${axis.map((n) => `<span class="level" style="top:${y(n)}%">${compact.format(n)}</span>`).join("")}
     <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
       ${axis.map((n) => `<path class="grid" d="M0 ${y(n)} H100"/>`).join("")}
       <path class="area" d="M0 100 L${line} L100 100 Z"/><path class="line" d="M${line}"/>
     </svg>
     ${v.days.map((p, i) => `<button type="button" class="point${i === v.days.length - 1 ? " last" : ""}" tabindex="${i === v.days.length - 1 ? 0 : -1}" style="left:${x(p.day)}%;width:${100 / v.days.length}%;--y:${y(p.total)}%" aria-label="${date(p.day)}, ${count(p.views)} ${v.impressions.length ? "views and impressions" : "views"} that day${p.parts.length < v.dated.length ? " (partial)" : ""}"></button>`).join("")}
     ${ticks.map((p) => `<span class="tick" style="left:${x(p.day)}%">${date(p.day)}</span>`).join("")}
   </div>
   <figcaption aria-live="polite">${note}</figcaption>
 </figure>`;
}

function delta(row) {
  if (row.percent == null) return signed(row.change);
  if (!row.change) return "0%";
  const n = Math.abs(row.percent);
  return (
    (row.change > 0 ? "+" : "−") + (n < 0.5 ? "<1" : count(Math.round(n))) + "%"
  );
}

function comparisons(rows) {
  if (!rows?.length) return "";
  return `<section class="weeks"><h2>Latest 7 days reported</h2>
    <table><thead><tr><th scope="col">Channel</th><th scope="col">Prior 7</th><th scope="col">Latest 7</th><th scope="col">Change</th></tr></thead>
    <tbody>${rows
      .map(
        (r) => `<tr>
      <th scope="row">${names[r.network]}<small>${r.kind} · to ${date(r.through)}</small></th>
      <td class="aside">${count(r.previous)}</td><td>${count(r.current)}</td>
      <td>${delta(r)}</td></tr>`,
      )
      .join("")}</tbody></table></section>`;
}

function followWeek(d, network) {
  const rows = d.daily
    .filter(
      (r) =>
        r.network === network &&
        r.day < d.updatedAt.slice(0, 10) &&
        (r.net != null || r.gained != null),
    )
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-7);
  if (
    rows.length !== 7 ||
    Date.parse(rows[6].day) - Date.parse(rows[0].day) !== 6 * 86_400_000
  )
    return "";
  const metric = rows.every((r) => r.net != null) ? "net" : "gained";
  if (!rows.every((r) => r[metric] != null)) return "";
  const n = rows.reduce((sum, r) => sum + r[metric], 0);
  return (
    (metric === "net" ? signed(n) : count(n) + " new") +
    "<small>to " +
    date(rows[6].day) +
    "</small>"
  );
}

const table = (title, rows) =>
  `<section><h2>${title}</h2><table><tbody>${rows
    .map(
      ([name, aside, value]) =>
        `<tr><th scope="row">${name}</th><td class="aside">${aside}</td><td>${count(value)}</td></tr>`,
    )
    .join("")}</tbody></table></section>`;

function accountRows(d) {
  const extra = d.groups ?? [];
  if (!extra.length) return [];
  const summary = d.overall;
  return [
    {
      name: "Creator channels",
      accounts: summary.accounts - extra.reduce((n, g) => n + g.accounts, 0),
      views: {
        total: d.total.views,
        accounts:
          summary.viewAccounts -
          extra.reduce((n, g) => n + (g.views?.accounts ?? 0), 0),
      },
      followers: { total: d.total.followers, accounts: d.total.accounts },
    },
    ...extra.map((g) => ({ ...g, name: groupNames[g.group] })),
  ];
}

function byAccount(d) {
  const rows = accountRows(d);
  if (!rows.length) return "";
  const cell = (metric, n) => {
    if (!metric) return "—";
    const label = [];
    if (metric.accounts < n) label.push(metric.accounts + " of " + n);
    if (metric.through) label.push(date(metric.through));
    if (metric.change7 != null) label.push(signed(metric.change7) + " in 7d");
    return (
      count(metric.total) +
      (label.length ? "<small>" + label.join(" · ") + "</small>" : "")
    );
  };
  return `<section class="weeks accounts">
    <h2>${count(d.overall.followers)} followers across ${d.overall.followerAccounts} accounts</h2>
    <table><thead><tr><th scope="col">Accounts</th><th scope="col">Views &amp;<br>impressions</th><th scope="col">Followers</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${r.name}<small>${r.accounts} ${r.accounts === 1 ? "account" : "accounts"}</small></th><td>${cell(r.views, r.accounts)}</td><td>${cell(r.followers, r.accounts)}</td></tr>`).join("")}</tbody></table>
  </section>
  <h2 class="creator">Creator channels</h2><p class="intro">${count(d.total.views)} views and impressions</p>`;
}

function accountMarkdown(d) {
  const rows = accountRows(d);
  if (!rows.length) return "";
  const metric = (m) =>
    m
      ? count(m.total) +
        " (" +
        m.accounts +
        " accounts" +
        (m.through ? ", " + m.through : "") +
        (m.change7 != null ? ", " + signed(m.change7) + " in 7d" : "") +
        ")"
      : "—";
  return `## All accounts

${count(d.overall.followers)} followers across ${d.overall.followerAccounts} accounts.

| Group | Accounts | Views and impressions | Followers |
| --- | ---: | ---: | ---: |
${rows.map((r) => `| ${r.name} | ${r.accounts} | ${metric(r.views)} | ${metric(r.followers)} |`).join("\n")}

## Creator channels

${count(d.total.views)} views and impressions.

`;
}

export function page(d) {
  const t = d.total,
    v = reach(d);
  const unit = v.impressions.length ? "views and impressions" : "views";
  const followers = d.platforms
    .filter((r) => r.followers != null)
    .sort((a, b) => b.followers - a.followers);
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0F172A">
    <link rel="preload" href="/fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
    <title>Growth · Rohan Balkondekar</title>
    <meta name="description" content="${count(d.overall?.views ?? t.views)} ${unit} since 10 December 2026, building VibeGrow in public.">
    <link rel="icon" href="/favicon.svg">
    <link rel="canonical" href="${site}/growth">
    <link rel="alternate" type="text/markdown" href="/growth.md">
    <link rel="alternate" type="application/json" href="/growth/api">
    <script>try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'dark'}catch(e){}</script>
    <style>${css}${themeIconCss}</style></head>
    <body><main>
    <header><a class="home" href="/"><img width="37" height="23" alt="" src="/img/mark.svg">Rohan Balkondekar</a><nav aria-label="Main"><a href="/#videos">Videos</a><button class="theme" type="button" aria-label="Switch colour theme: black, paper or blue" title="Black / paper / blue">${themeIcon}</button></nav></header>
    <h1>Building in public.</h1>
    <p class="intro">${d.groups?.length ? "My accounts, VibeGrow’s and the ones we run for others." : intro}</p>
    <p class="total"><strong>${count(d.overall?.views ?? t.views)}</strong> ${unit} since 10 December${d.groups?.length ? " · " + d.overall.viewAccounts + " of " + d.overall.accounts + " accounts" : ""}</p>
    ${byAccount(d)}
    ${chart(v)}
    ${comparisons(d.weekly)}
    <div class="lists">
      ${table(
        "Since 10 December",
        v.ranked.map((r) => [
          names[r.network] + "<small>" + date(r.through) + "</small>",
          r.kind,
          r.views,
        ]),
      )}
      ${table(
        "Followers · 7-day change",
        followers.map((r) => [
          names[r.network] + "<small>" + readingDay(r.followersAt) + "</small>",
          followWeek(d, r.network),
          r.followers,
        ]),
      )}
    </div>
    <footer><p>Updated <time datetime="${d.updatedAt}">${when(d.updatedAt)} MYT</time></p><nav><a href="/founder-notes">Founder notes</a><a href="/growth/api">JSON</a><a href="/growth.md">Markdown</a></nav></footer></main>
    <script>
      const root=document.documentElement,themeButton=document.querySelector('.theme');
      const bar=document.querySelector('meta[name="theme-color"]');
      const labelTheme=()=>{bar.content=getComputedStyle(root).getPropertyValue('--bg').trim();themeButton.setAttribute('aria-label','Colour theme: '+({light:'paper',dark:'blue'}[root.dataset.theme]||'black')+'. Switch between black, paper and blue')};
      labelTheme();
      themeButton.onclick=()=>{
        root.dataset.theme={black:'light',light:'dark'}[root.dataset.theme]||'black';
        try{localStorage.setItem('theme',root.dataset.theme)}catch(e){}
        labelTheme();
      };
      const graph=document.querySelector('.graph');
      if(graph){
        const caption=document.querySelector('figcaption'),note=caption.textContent;
        const points=[...graph.querySelectorAll('.point')];
        const pick=pt=>{
          for(const el of points)el.classList.toggle('on',el===pt);
          caption.textContent=pt?pt.getAttribute('aria-label').replace(', ',' · '):note;
        };
        for(const [i,pt] of points.entries()){
          pt.onpointerenter=pt.onfocus=pt.onclick=()=>pick(pt);
          pt.onblur=()=>pick();
          pt.onkeydown=e=>{const to=points[i+({ArrowLeft:-1,ArrowRight:1}[e.key]||NaN)];if(to){e.preventDefault();to.focus()}};
        }
        graph.onpointermove=e=>{if(e.pointerType==='touch'){const pt=document.elementFromPoint(e.clientX,e.clientY)?.closest('.point');if(pt)pick(pt)}};
        document.addEventListener('pointerdown',e=>{if(!graph.contains(e.target))pick()});
        graph.onpointerleave=e=>{if(e.pointerType==='mouse')pick()};
      }
    </script><script defer src="/_vercel/insights/script.js"></script><script defer src="/visits.js"></script>
</body></html>`;
}

export function markdown(d) {
  const t = d.total,
    v = reach(d),
    growth = growthRows(d);
  const row = (cells) => `| ${cells.join(" | ")} |`;
  return `# Growth · Rohan Balkondekar

> Site index · [llms.txt](${site}/llms.txt)

[Page](${site}/growth) · [JSON](${site}/growth/api) · Updated ${d.updatedAt}

${d.groups?.length ? "My accounts, VibeGrow’s and the ones we run for others." : intro}

**${count(d.overall?.views ?? t.views)} ${v.impressions.length ? "views and impressions" : "views"} since 10 December 2026.**

${accountMarkdown(d)}${
    d.weekly?.length
      ? `
## Last 7 days

| Platform | Count | Through | Prior 7 | Latest 7 | Change |
| --- | --- | --- | ---: | ---: | ---: |
${d.weekly.map((r) => row([names[r.network], r.kind, r.through, count(r.previous), count(r.current), delta(r)])).join("\n")}

## Since 10 December

`
      : ""
  }| Platform | Count | Total | Through |
| --- | --- | ---: | --- |
${v.ranked.map((r) => row([names[r.network], r.kind, count(r.views), r.through])).join("\n")}
${
  v.days.length
    ? `
## Views by day

${row(["Day", ...v.dated.map((k) => names[k]), "All"])}
${row(["---", ...v.dated.map(() => "---:"), "---:"])}
${v.days
  .map((p) =>
    row([
      p.day,
      ...v.dated.map((k) => count(p.parts.find((x) => x.network === k)?.views)),
      count(p.views),
    ]),
  )
  .join("\n")}
`
    : ""
}
## Followers

| Platform | Followers | Reading (MYT) |
| --- | ---: | --- |
${d.platforms.map((r) => row([names[r.network], count(r.followers), when(r.followersAt)])).join("\n")}
${
  growth.length
    ? `
| Platform | Dates | New | Lost | Net |
| --- | --- | ---: | ---: | ---: |
${growth.map((r) => row([names[r.network], r.dates, count(r.gained), count(r.lost), signed(r.net)])).join("\n")}
`
    : ""
}
## Videos published

${t.videos} videos.

${d.releases.map((p) => `- ${p.day} · ${p.count}`).join("\n")}

## How I count

${notes(v).join("\n\n")}
`;
}
