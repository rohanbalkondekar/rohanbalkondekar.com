import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  authorized,
  names,
  publicData,
  schema,
  save,
  youtubeViews,
} from "../growth/store.mjs";
import { channel } from "../lib/videos.mjs";
import { page, markdown } from "../growth/render.mjs";

const at = "2026-12-19T00:00:00.000Z";
const ids = ["AAAAAAAAAAA", "BBBBBBBBBBB", "CCCCCCCCCCC"];
const window = {
  size: 3,
  views: 100,
  digest: createHash("sha256").update(ids.join(",")).digest("hex"),
};
const input = {
  updatedAt: at,
  window,
  platforms: Object.keys(names).map((network) => ({
    network,
    posts: 3,
    covered: network === "yt" ? 3 : 0,
    views: network === "yt" ? 100 : null,
    viewsAt: network === "yt" ? at : null,
    followers: network === "bs" ? 0 : null,
    followersAt: network === "bs" ? at : null,
  })),
  releases: [{ day: "2026-12-10", count: 3 }],
  history: [{ day: "2026-12-19", covered: 3, views: 100 }],
  audience: [{ day: "2026-12-19", followers: 0 }],
};
const feed = (clips) =>
  "<feed>" +
  clips
    .map(
      (id) =>
        `<entry><yt:channelId>${channel}</yt:channelId><yt:videoId>${id}</yt:videoId><media:statistics views="40"/></entry>`,
    )
    .join("") +
  "</feed>";

test("the public schema refuses extra keys, private rows and contradictory coverage", () => {
  assert.ok(schema.safeParse(input).success);
  for (const patch of [
    { postIDs: ["private"] },
    { platforms: input.platforms.map((p) => ({ ...p, caption: "private" })) },
    { platforms: input.platforms.map((p) => ({ ...p, network: "yt" })) },
    { history: [] },
    { audience: [] },
    { window: { ...window, views: 999 } },
  ])
    assert.equal(schema.safeParse({ ...input, ...patch }).success, false);
  for (const auth of ["", "Basic invalid", "Bearer " + "0".repeat(44)])
    assert.equal(
      authorized(
        new Request("https://example.org/?key=anything", {
          headers: { authorization: auth },
        }),
      ),
      false,
    );
});

test("a changed upload, missing views, unrelated author or duplicate cannot affect the total", () => {
  assert.equal(youtubeViews(feed([...ids].reverse()), window), 120);
  for (const xml of [
    feed(ids.slice(1)),
    feed(["11111111111", ...ids]),
    feed(ids).replace(channel, "someoneElse"),
    feed(ids).replace('views="40"', 'views=""'),
    feed([ids[0], ids[0], ids[2]]),
  ])
    assert.equal(youtubeViews(xml, window), null);
});

test("public data replaces one matching group once and preserves the signed snapshot", async () => {
  const fixture = async (url) =>
    new Response(
      url.includes("youtube")
        ? feed(ids)
        : JSON.stringify({
            handle: "rohanbalkondekar.bsky.social",
            followersCount: 2,
          }),
      { headers: { date: "Sun, 20 Dec 2026 03:00:00 GMT" } },
    );
  const data = await publicData(input, fixture);
  assert.equal(data.total.views, 120);
  assert.equal(input.platforms[0].views, 100);
  assert.equal(data.total.followers, 2);
  assert.equal(data.audience.at(-1).followers, 2);
  assert.equal(data.history.length, 2);
  assert.equal(data.history.at(-1).views, 120);
  assert.equal(data.platforms.find((r) => r.network === "th").views, null);
  for (const output of [JSON.stringify(data), page(data), markdown(data)]) {
    assert.ok(!output.includes(window.digest));
    assert.ok(!output.includes(ids[0]));
    assert.ok(output.includes("120"));
  }
  assert.match(markdown(data), /> Site index/);
});

test("retain dated observations on a failed refresh and reject an older write", async () => {
  const data = await publicData(input, async () => {
    throw new Error("Offline");
  });
  assert.deepEqual(data.feeds, []);
  assert.equal(data.total.views, 100);
  assert.equal(data.platforms[0].viewsAt, at);
  assert.equal(data.total.accounts, 1);
  assert.equal(data.total.followers, 0);
  assert.equal(await save(async () => [], input), false);
  assert.equal(await save(async () => [{ measured: at }], input), true);
});

const day = "2026-12-10";
test("daily counts allow measured zero and a loss, never unknown metadata or double counting", () => {
  const row = { day, network: "x", views: 0, gained: 1, lost: 2, net: -1 };
  const ok = (daily) => schema.safeParse({ ...input, daily }).success;
  assert.equal(ok([row, { day, network: "li", gained: 3 }]), true);
  for (const bad of [
    [row, row],
    [{ ...row, postId: "private" }],
    [{ ...row, network: "th" }],
    [{ ...row, gained: -1 }],
    [{ ...row, net: 1 }],
    [{ ...row, day: "2026-12-09" }],
    [{ ...row, day: "2026-12-27" }],
    [{ day, network: "tk" }],
    [{ ...row, views: 0.5 }],
  ])
    assert.equal(ok(bad), false);
});
const views = {
  since: day,
  platforms: [
    {
      network: "x",
      kind: "impressions",
      views: 1500,
      through: "2026-12-12",
      days: [
        { day, views: 300 },
        { day: "2026-12-12", views: 1200 },
      ],
    },
    {
      network: "yt",
      kind: "views",
      views: 40,
      through: day,
      days: [{ day, views: 40 }],
    },
    { network: "ig", kind: "views", views: 700, through: "2026-12-18" },
  ],
};
const offline = async () => {
  throw Error("offline");
};

test("account views are optional, dated and add up to their daily readings", () => {
  const ok = (v) => schema.safeParse({ ...input, views: v }).success;
  const [x, yt, ig] = views.platforms;
  assert.equal(ok(views), true);
  assert.equal(ok(undefined), true);
  for (const platforms of [
    [],
    [x, x],
    [{ ...x, views: 1501 }],
    [{ ...x, through: "2026-12-13" }],
    [
      {
        ...x,
        days: [{ day: "2026-12-09", views: 1500 }],
        through: "2026-12-09",
      },
    ],
    [{ ...ig, through: "2026-12-20" }],
    [{ ...ig, kind: "reach" }],
    [{ ...yt, days: [] }],
    [{ ...ig, postId: "private" }],
  ])
    assert.equal(ok({ ...views, platforms }), false);
});

test("one total leads everywhere, and only daily readings are drawn", async () => {
  const d = await publicData({ ...input, views }, offline);
  assert.equal(d.total.views, 2240);
  assert.equal(d.total.seriesViews, 100);
  const html = page(d);
  assert.match(
    html,
    /<strong>2,240<\/strong> views and impressions since 10 December</,
  );
  assert.match(html, /aria-label="10 Dec, 340 views and impressions that day"/);
  assert.match(
    html,
    /aria-label="12 Dec, 1,200 views and impressions that day \(partial\)"/,
  );
  assert.doesNotMatch(html, /11 Dec/);
  assert.match(html, /Excludes Instagram\./);
  const md = markdown(d);
  assert.match(
    md,
    /\*\*2,240 views and impressions since 10 December 2026\.\*\*/,
  );
  assert.match(md, /2026-12-12 \| 1,200 \| — \| 1,200/);
  assert.match(md, /Instagram \| views \| 700 \| 2026-12-18/);
});

test("a snapshot saved before account views still renders its series total", async () => {
  const d = await publicData(input, offline);
  assert.equal(d.total.views, 100);
  assert.match(page(d), /<strong>100<\/strong> views since 10 December</);
  assert.doesNotMatch(page(d), /<figure>/);
  assert.match(markdown(d), /YouTube \| views \| 100/);
});

test("daily plays and follow events never inflate the totals", async () => {
  const d = await publicData(
    {
      ...input,
      daily: [
        { day, network: "li", gained: 12 },
        { day, network: "x", views: 490, gained: 0, lost: 1, net: -1 },
        { day, network: "tk", net: 0 },
      ],
    },
    offline,
  );
  assert.equal(d.total.views, 100);
  assert.equal(d.total.followers, 0);
  assert.doesNotMatch(page(d), /490/);
  assert.match(markdown(d), /LinkedIn \| 10 Dec – 10 Dec \| 12 \| — \| —/);
  assert.match(markdown(d), /X \| 10 Dec – 10 Dec \| 0 \| 1 \| -1/);
});

test("weeks use consecutive complete dates per channel, including zeroes and New Year", async () => {
  function report(network, through, prior, latest) {
    const days = Array.from({ length: 14 }, (_, index) => ({
      day: new Date(Date.parse(through) - (13 - index) * 86_400_000)
        .toISOString()
        .slice(0, 10),
      views: index < 7 ? prior : latest,
    }));
    return {
      network,
      kind: network === "x" ? "impressions" : "views",
      days,
      through,
      views: (prior + latest) * 7,
    };
  }
  const gap = report("th", "2027-01-01", 10, 7);
  gap.days[0].day = "2026-12-16";
  const platforms = [
    report("x", "2027-01-01", 20, 5),
    report("yt", "2026-12-30", 0, 3),
    report("tk", "2027-01-01", 2, 0),
    gap,
    { network: "ig", through: "2027-01-02", kind: "views", views: 400 },
  ];
  const result = await publicData(
    {
      ...input,
      updatedAt: "2027-01-02T12:00:00.000Z",
      views: { since: day, platforms },
    },
    offline,
  );
  assert.deepEqual(
    result.weekly.map((r) => [
      r.network,
      r.through,
      r.previous,
      r.current,
      r.percent,
    ]),
    [
      ["x", "2027-01-01", 140, 35, -75],
      ["yt", "2026-12-30", 0, 21, null],
      ["tk", "2027-01-01", 14, 0, -100],
    ],
  );
  assert.match(
    markdown(result),
    /YouTube \| views \| 2026-12-30 \| 0 \| 21 \| \+21/,
  );
  assert.match(page(result), /−75%/);
  assert.doesNotMatch(
    page(result).split("<main>")[1].split("</main>")[0],
    /Infinity|NaN/,
  );
  assert.doesNotMatch(page(await publicData(input, offline)), /Last 7 days/);
});

test("follower changes distinguish gains from net and skip a missing day", async () => {
  const platforms = input.platforms.map((r) => ({
    ...r,
    followers: 10,
    followersAt: at,
  }));
  const daily = Array.from(
    { length: 7 },
    (_, i) => "2026-12-" + (i + 12),
  ).flatMap((day) => [
    { day, network: "li", gained: 3 },
    { day, network: "x", gained: 1, lost: 2, net: -1 },
    { day, network: "yt", net: 0 },
    ...(day === "2026-12-15" ? [] : [{ day, network: "ig", net: 9 }]),
  ]);
  const result = await publicData(
    {
      ...input,
      platforms,
      daily,
      audience: [{ day: "2026-12-19", followers: 80 }],
    },
    offline,
  );
  const html = page(result);
  assert.match(html, /21 new<small>to 18 Dec/);
  assert.match(html, />-7<small>to 18 Dec/);
  assert.match(html, />0<small>to 18 Dec/);
  assert.doesNotMatch(html, /\+54<small>/);
});

test("extra account groups never change the original creator history or double count the audience", async () => {
  const sample = { total: 47, accounts: 2, through: "2026-12-18" };
  const groups = [
    {
      group: "life",
      accounts: 2,
      views: sample,
      followers: { ...sample, total: 20 },
    },
    {
      group: "company",
      accounts: 3,
      views: { ...sample, total: 61, change7: -1 },
      followers: { ...sample, accounts: 3, total: 5 },
    },
    {
      group: "managed",
      accounts: 3,
      views: { ...sample, accounts: 3, total: 100 },
      followers: { ...sample, accounts: 3, total: 40 },
    },
  ];
  const original = await publicData(input, offline);
  const d = await publicData({ ...input, groups }, offline);
  assert.deepEqual(d.overall, {
    accounts: 10,
    views: 308,
    viewAccounts: 8,
    followers: 65,
    followerAccounts: 9,
  });
  for (const key of ["history", "daily", "audience", "total", "weekly"])
    assert.deepEqual(d[key], original[key]);
  assert.match(page(d), /<strong>308<\/strong>/);
  assert.match(page(d), /65 followers across 9 accounts/);
  assert.match(page(d), /2 of 3 · 18 Dec/);
  assert.match(page(d), /-1 in 7d/);
  assert.match(markdown(d), /Run by VibeGrow \| 3 \| 100/);
  assert.doesNotMatch(page(original), /Run by VibeGrow/);
});

test("reject duplicate portfolios, client details, partial managed cohorts and impossible coverage", () => {
  const metric = { total: 3, accounts: 2, through: "2026-12-18" };
  const r = { group: "places", accounts: 2, views: metric };
  for (const groups of [
    [r, r],
    [{ ...r, handle: "private" }],
    [{ ...r, group: "creator" }],
    [{ ...r, group: "managed", followers: metric }],
    [{ ...r, accounts: 1 }],
    [{ ...r, accounts: 3 }],
    [{ ...r, views: { ...metric, total: -1 } }],
    [{ ...r, views: { ...metric, through: "2027-01-01" } }],
    [{ ...r, views: { ...metric, raw: "post" } }],
  ]) {
    assert.equal(schema.safeParse({ ...input, groups }).success, false);
  }
});
