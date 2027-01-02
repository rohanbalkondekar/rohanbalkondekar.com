import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { DomUtils, parseDocument } from "htmlparser2";
import { channel } from "../lib/videos.mjs";

export const names = {
  yt: "YouTube",
  ig: "Instagram",
  li: "LinkedIn",
  fb: "Facebook",
  tk: "TikTok",
  x: "X",
  th: "Threads",
  bs: "Bluesky",
};
const count = z.int().nonnegative();
const at = z.iso.datetime({ precision: 3 });
const dates = (shape) =>
  z
    .array(z.strictObject({ day: z.iso.date(), ...shape }))
    .max(10000)
    .refine((xs) => xs.every((x, i) => !i || x.day > xs[i - 1].day));
const network = z
  .strictObject({
    network: z.enum(Object.keys(names)),
    posts: count,
    covered: count,
    views: count.nullable(),
    viewsAt: at.nullable(),
    followers: count.nullable(),
    followersAt: at.nullable(),
  })
  .refine(
    (r) =>
      r.covered <= r.posts &&
      (r.views == null) === (r.covered === 0) &&
      (r.viewsAt == null) === (r.views == null) &&
      (r.followersAt == null) === (r.followers == null) &&
      (!["th", "bs"].includes(r.network) || !r.covered),
  );

const daily = z
  .array(
    z
      .strictObject({
        network: z.enum(Object.keys(names)),
        day: z.iso.date(),
        views: count.optional(),
        gained: count.optional(),
        lost: count.optional(),
        net: z.int().optional(),
      })
      .refine(
        (r) =>
          (r.views != null ||
            r.gained != null ||
            r.lost != null ||
            r.net != null) &&
          (r.views == null || !["bs", "th"].includes(r.network)) &&
          (r.gained == null || r.lost == null || r.net === r.gained - r.lost),
      ),
  )
  .max(10000)
  .refine(
    (rows) => new Set(rows.map((r) => r.day + r.network)).size === rows.length,
  );

// Account-wide views since the series began. Platforms without a daily report carry only a total.
const views = z
  .strictObject({
    since: z.iso.date(),
    platforms: z
      .array(
        z
          .strictObject({
            network: z.enum(Object.keys(names)),
            kind: z.enum(["views", "impressions"]),
            views: count,
            through: z.iso.date(),
            days: dates({ views: count }).min(1).optional(),
          })
          .refine(
            (r) =>
              !r.days ||
              (r.days.at(-1)?.day === r.through &&
                r.days.reduce((n, p) => n + p.views, 0) === r.views),
          ),
      )
      .min(1),
  })
  .refine(
    (v) =>
      new Set(v.platforms.map((r) => r.network)).size === v.platforms.length &&
      v.platforms.every(
        (r) => r.through >= v.since && (r.days?.[0]?.day ?? v.since) >= v.since,
      ),
  );

// Compare adjacent calendar weeks only when all fourteen days were measured.
export function weekly(platforms) {
  return platforms.flatMap(({ network, kind, days, through }) => {
    const sample = days?.slice(-14);
    if (
      sample?.length !== 14 ||
      Date.parse(through) - Date.parse(sample[0].day) !== 13 * 86_400_000
    )
      return [];
    const sum = (rows) => rows.reduce((n, p) => n + p.views, 0);
    const previous = sum(sample.slice(0, 7)),
      current = sum(sample.slice(7));
    return [
      {
        network,
        kind,
        through,
        previous,
        current,
        change: current - previous,
        percent: previous ? (100 * (current - previous)) / previous : null,
      },
    ];
  });
}

export function totals(d) {
  const sum = (key) => d.platforms.reduce((n, r) => n + (r[key] ?? 0), 0);
  const seriesViews = sum("views");
  return {
    videos: d.releases.reduce((n, r) => n + r.count, 0),
    posts: sum("posts"),
    views: d.views?.platforms.reduce((n, r) => n + r.views, 0) ?? seriesViews,
    seriesViews,
    covered: sum("covered"),
    followers: sum("followers"),
    accounts: d.platforms.filter((r) => r.followers != null).length,
  };
}

export const groupNames = {
  life: "Rohan’s Life",
  places: "Places To Be",
  company: "VibeGrow",
  managed: "Run by VibeGrow",
};
const groupMetric = z.strictObject({
  total: count,
  accounts: count.positive(),
  through: z.iso.date(),
  change7: z.int().optional(),
});
const groups = z
  .array(
    z
      .strictObject({
        group: z.enum(Object.keys(groupNames)),
        accounts: count.positive(),
        views: groupMetric.optional(),
        followers: groupMetric.optional(),
      })
      .refine((r) => {
        const a = r.views?.accounts ?? 0,
          b = r.followers?.accounts ?? 0;
        return (
          r.accounts >= Math.max(a, b) &&
          r.accounts <= a + b &&
          (r.group !== "managed" || (a >= 3 && a === b && a === r.accounts))
        );
      }),
  )
  .max(Object.keys(groupNames).length)
  .refine((rows) => new Set(rows.map((r) => r.group)).size === rows.length);

// Keep historical creator totals stable when another account starts reporting.
export function overall(data, creator) {
  return (data.groups ?? []).reduce(
    (t, row) => ({
      accounts: t.accounts + row.accounts,
      views: t.views + (row.views?.total ?? 0),
      viewAccounts: t.viewAccounts + (row.views?.accounts ?? 0),
      followers: t.followers + (row.followers?.total ?? 0),
      followerAccounts: t.followerAccounts + (row.followers?.accounts ?? 0),
    }),
    {
      accounts: data.platforms.filter(
        (p) =>
          p.followers != null ||
          (data.views?.platforms ?? data.platforms).some(
            (v) => v.network === p.network && v.views != null,
          ),
      ).length,
      views: creator.views,
      viewAccounts: (data.views?.platforms ?? data.platforms).filter(
        (p) => p.views != null,
      ).length,
      followers: creator.followers,
      followerAccounts: creator.accounts,
    },
  );
}

export const schema = z
  .strictObject({
    updatedAt: at,
    platforms: z.array(network).length(Object.keys(names).length),
    daily: daily.default([]),
    groups: groups.optional(),
    views: views.optional(),
    audience: dates({ followers: count }),
    releases: dates({ count: count.positive() }),
    history: dates({ views: count, covered: count.positive() }),
    window: z
      .strictObject({
        size: count.min(3).max(15),
        views: count,
        digest: z.string().regex(/^[a-f0-9]{64}$/),
      })
      .nullable(),
  })
  .refine((d) => {
    const t = totals(d),
      youtube = d.platforms.find((p) => p.network === "yt"),
      today = new Date(Date.parse(d.updatedAt) + 8 * 3600000)
        .toISOString()
        .slice(0, 10);
    return (
      (!d.views || d.views.platforms.every((r) => r.through <= today)) &&
      (d.groups ?? []).every((g) =>
        [g.views, g.followers].every(
          (m) => !m || (m.through >= d.releases[0].day && m.through <= today),
        ),
      ) &&
      Object.values(overall(d, t)).every(Number.isSafeInteger) &&
      new Set(d.platforms.map((p) => p.network)).size ===
        Object.keys(names).length &&
      t.videos > 0 &&
      d.daily.every((r) => r.day >= d.releases[0].day && r.day <= today) &&
      t.videos <= t.posts &&
      t.covered > 0 &&
      d.history.at(-1)?.views === t.seriesViews &&
      d.history.at(-1).covered === t.covered &&
      (t.accounts
        ? d.audience.at(-1)?.followers === t.followers
        : !d.audience.length) &&
      d.history.every((h) => h.covered <= t.posts) &&
      (!d.window ||
        (d.window.size <= youtube?.covered && d.window.views <= youtube.views))
    );
  });

export function authorized(request) {
  const match = /^Bearer ([\w-]{40,100})$/.exec(
    request.headers.get("authorization") || "",
  );
  if (!match) return false;
  const hash = createHash("sha256").update(match[1]).digest();
  return timingSafeEqual(
    hash,
    Buffer.from(
      "db76952d3ea7bfd18180684fe736c1ce79a2fe8b0c7c9241075cece80af00d55",
      "hex",
    ),
  );
}

export async function save(sql, snapshot) {
  const data = schema.parse(snapshot);
  await sql`CREATE TABLE IF NOT EXISTS creator_growth (
    singleton boolean PRIMARY KEY CHECK (singleton), measured timestamptz NOT NULL, snapshot jsonb NOT NULL
  )`;
  const changed =
    await sql`INSERT INTO creator_growth (singleton,measured,snapshot)
    VALUES (true,${data.updatedAt},${JSON.stringify(data)}::jsonb)
    ON CONFLICT (singleton) DO UPDATE SET measured=excluded.measured, snapshot=excluded.snapshot
    WHERE creator_growth.measured < excluded.measured
       OR (creator_growth.measured=excluded.measured AND creator_growth.snapshot=excluded.snapshot)
    RETURNING measured`;
  return changed.length > 0;
}

// Only replace a complete group of known series uploads. An unrelated Short must never enter the total.
export function youtubeViews(xml, group) {
  if (!group || xml.length > 1e6) return null;
  const root = parseDocument(xml, { xmlMode: true });
  const tags = (name, parent) =>
    DomUtils.getElementsByTagName(name, parent.children);
  const read = (name, parent) =>
    DomUtils.textContent(tags(name, parent)[0] ?? []).trim();
  const entries = tags("entry", root).slice(0, group.size);
  if (entries.length !== group.size) return null;
  const ids = [];
  let views = 0;
  for (const e of entries) {
    const id = read("yt:videoId", e);
    const value = tags("media:statistics", e)[0]?.attribs?.views;
    if (
      read("yt:channelId", e) !== channel ||
      !/^[\w-]{11}$/.test(id) ||
      !/^\d+$/.test(value ?? "")
    )
      return null;
    ids.push(id);
    views += Number(value);
  }
  if (!Number.isSafeInteger(views) || new Set(ids).size !== group.size)
    return null;
  const digest = createHash("sha256")
    .update(ids.sort().join(","))
    .digest("hex");
  return digest === group.digest ? views : null;
}

const actor = "rohanbalkondekar.bsky.social";
async function readFeed(url, request, parse) {
  const r = await request(url, {
    signal: AbortSignal.timeout(3200),
    next: { revalidate: 900 },
  });
  if (!r.ok) return;
  const value = parse(await r.text());
  const date = Date.parse(r.headers.get("date") || "");
  if (!Number.isSafeInteger(value) || value < 0 || !Number.isFinite(date))
    return;
  return { value, at: new Date(date).toISOString() };
}

export async function publicData(snapshot, request = fetch) {
  const { window, ...data } = schema.parse(snapshot);
  const [video, audience] = await Promise.allSettled([
    window &&
      readFeed(
        "https://www.youtube.com/feeds/videos.xml?channel_id=" + channel,
        request,
        (xml) => youtubeViews(xml, window),
      ),
    readFeed(
      "https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=" +
        actor,
      request,
      (text) => {
        const body = JSON.parse(text);
        return body.handle === actor ? body.followersCount : null;
      },
    ),
  ]);
  const yt = data.platforms.find((p) => p.network === "yt"),
    bs = data.platforms.find((p) => p.network === "bs");
  const feeds = [];
  if (
    video.value &&
    video.value.at >= yt.viewsAt &&
    video.value.value >= window.views
  ) {
    yt.views += video.value.value - window.views;
    yt.viewsAt = video.value.at;
    feeds.push("yt");
  }
  if (
    audience.value &&
    (!bs.followersAt || audience.value.at >= bs.followersAt)
  ) {
    bs.followers = audience.value.value;
    bs.followersAt = audience.value.at;
    feeds.push("bs");
  }
  const total = totals(data);
  // The chart is grouped by the Kuala Lumpur date of an actual reading.
  if (feeds.includes("yt")) {
    const day = new Date(Date.parse(yt.viewsAt) + 8 * 3600000)
      .toISOString()
      .slice(0, 10);
    const last = data.history.at(-1);
    if (day === last.day) last.views = total.seriesViews;
    else if (day > last.day)
      data.history.push({
        day,
        views: total.seriesViews,
        covered: total.covered,
      });
  }
  if (feeds.includes("bs")) {
    const day = new Date(Date.parse(bs.followersAt) + 8 * 3600000)
      .toISOString()
      .slice(0, 10);
    const last = data.audience.at(-1);
    if (last?.day === day) last.followers = total.followers;
    else if (!last || day > last.day)
      data.audience.push({ day, followers: total.followers });
  }
  return {
    ...data,
    total,
    overall: overall(data, total),
    feeds,
    weekly: weekly(data.views?.platforms ?? []),
  };
}

export async function load(sql) {
  const [row] = await sql`SELECT snapshot FROM creator_growth WHERE singleton`;
  return publicData(row.snapshot);
}
