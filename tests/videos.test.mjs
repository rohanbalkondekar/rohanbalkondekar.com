import test from "node:test";
import assert from "node:assert/strict";
import { getVideos, readUploads } from "../lib/videos.mjs";

const owner = "UCu-WIr6xBSBkq7fLPfDyFPQ";
const entry = (id, day, title = "A title", path = "watch?v=", channel = owner) => `
  <entry>
    <yt:channelId>${channel}</yt:channelId><yt:videoId>${id}</yt:videoId>
    <title>${title}</title><link href="https://www.youtube.com/${path}${id}"/>
    <published>2026-12-${day}T10:00:00Z</published><updated>2026-12-31T10:00:00Z</updated>
  </entry>`;
const feed = (...entries) => `<feed>${entries.join("")}</feed>`;

test("use the channel's full videos by publication date, even when an old title changes", () => {
  const earlier = entry("BBBBBBBBBBB", 11);
  const videos = readUploads(feed(
    earlier, entry("AAAAAAAAAAA", 12, "A &amp; B &lt;2"), earlier,
    entry("CCCCCCCCCCC", 13, "Short", "shorts/"),
    entry("DDDDDDDDDDD", 14, "Foreign video", "watch?v=", "another channel"),
    entry("invalid", 14), entry("EEEEEEEEEEE", "bad"), entry("FFFFFFFFFFF", 15, "  ")
  ));
  assert.deepEqual(videos.map(v => v.id), ["AAAAAAAAAAA", "BBBBBBBBBBB"]);
  assert.equal(videos[0].title, "A & B <2");
  assert.equal(videos[0].published, "2026-12-12T10:00:00.000Z");
  assert.deepEqual(readUploads("<html>upstream error</html>"), []);
});

test("two recent uploads precede the picks, with no duplicates and no unnecessary lookups", async () => {
  const response = feed(entry("AAAAAAAAAAA", 16), entry("lIF5h-MVU9M", 15), entry("BBBBBBBBBBB", 14),
    entry("CCCCCCCCCCC", 13), entry("c8o2wAILnX0", 12), entry("Qq1rZyCn1lk", 11));
  const calls = [];
  const videos = await getVideos(async url => { calls.push(url); return new Response(response); });
  assert.equal(calls.length, 1);
  assert.deepEqual(videos.map(v => v.id), ["AAAAAAAAAAA", "lIF5h-MVU9M", "c8o2wAILnX0", "Qq1rZyCn1lk", "BBBBBBBBBBB"]);
  assert.equal(videos[0].url, "https://www.youtube.com/watch?v=AAAAAAAAAAA");
  assert.equal(videos[0].thumbnail, "https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg");
});

test("fall back to channel uploads, refresh older picks through oEmbed and replace unavailable ones", async () => {
  const videos = await getVideos(async url => {
    if (url.includes("playlist_id=")) return new Response("", { status: 502 });
    if (url.includes("channel_id=")) return new Response(feed(...[15, 14, 13, 12, 11].map(day => entry("abcdefghi" + day, day))));
    if (url.includes("lIF5h-MVU9M")) return Response.json({ title: "Updated title" });
    if (url.includes("Qq1rZyCn1lk")) throw new Error("network error");
    return new Response("", { status: 404 });
  });
  assert.deepEqual(videos.map(v => v.id), ["abcdefghi15", "abcdefghi14", "lIF5h-MVU9M", "abcdefghi13", "abcdefghi12"]);
  assert.equal(videos[2].title, "Updated title");
  assert.equal(videos[2].published, null);
});

test("no fake results during a complete upstream outage", async () => {
  assert.deepEqual(await getVideos(async () => { throw new Error("offline"); }), []);
});
