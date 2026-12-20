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
test("account-day plays and follow events never inflate series totals", async () => {
  const d = await publicData(
    {
      ...input,
      daily: [
        { day, network: "li", gained: 12 },
        { day, network: "x", views: 490, gained: 0, lost: 1, net: -1 },
        { day, network: "tk", net: 0 },
        {
          day: "2026-12-11",
          network: "yt",
          views: 100,
          gained: 1,
          lost: 0,
          net: 1,
        },
        {
          day: "2026-12-11",
          network: "x",
          views: 0,
          gained: 1,
          lost: 2,
          net: -1,
        },
      ],
    },
    async () => {
      throw Error("offline");
    },
  );
  assert.equal(d.total.views, 100);
  assert.equal(d.total.followers, 0);
  assert.match(page(d), /590 account views/);
  assert.match(page(d), /14 new follows/);
  assert.match(page(d), /-1 net change/);
  assert.match(page(d), /11 Dec · 2 new follows · Partial/);
  assert.match(markdown(d), /LinkedIn \| — \| 12 \| — \| —/);
  assert.match(markdown(d), /TikTok \| — \| — \| — \| 0/);
});

test("start with running totals, keep daily figures and never add snapshots or interpolate dates", async () => {
  const d = await publicData(
    {
      ...input,
      daily: [
        {
          day: "2026-12-12",
          network: "x",
          views: 50,
          gained: 0,
          lost: 3,
          net: -3,
        },
        { day, network: "x", views: 30, gained: 4, lost: 1, net: 3 },
        { day, network: "li", gained: 5 },
      ],
      history: [{ day, covered: 2, views: 60 }, ...input.history],
    },
    async () => {
      throw Error("offline");
    },
  );
  const html = page(d);
  assert.match(html, /data-period="cumulative" aria-pressed="true">Cumulative/);
  assert.match(html, /data-period="daily" aria-pressed="false">Daily/);
  assert.match(html, /12 Dec · 80 so far · \+50 that day/);
  assert.match(html, /12 Dec · 9 so far · 0 that day/);
  assert.match(html, /12 Dec · 0 so far · -3 that day/);
  assert.doesNotMatch(html, /11 Dec · .*?so far/);
  assert.match(html, /12 Dec · 50 views/);
  assert.match(html, /100 series views/);
  assert.doesNotMatch(html, /160 series views/);
  assert.match(markdown(d), /2026-12-12 \| 80 \| 9\* \| 0/);
});
