import { DomUtils, parseDocument } from "htmlparser2";

export const channel = "UCu-WIr6xBSBkq7fLPfDyFPQ";
const youtube = "https://www.youtube.com";
const feeds = [
  // The Videos tab excludes Shorts. The channel feed also works when that playlist is unavailable.
  `playlist_id=UULF${channel.slice(2)}`,
  `channel_id=${channel}`,
];
const picks = ["lIF5h-MVU9M", "c8o2wAILnX0", "Qq1rZyCn1lk"];

export function readUploads(xml) {
  const doc = parseDocument(xml, { xmlMode: true });
  const entries = DomUtils.getElementsByTagName("entry", doc);
  const uploads = new Map();
  for (const entry of entries) {
    const field = name => DomUtils.textContent(DomUtils.getElementsByTagName(name, entry.children, false)).trim();
    const id = field("yt:videoId");
    const title = field("title");
    const published = Date.parse(field("published"));
    const link = DomUtils.getElementsByTagName("link", entry.children, false)[0]?.attribs.href;
    if (field("yt:channelId") !== channel || !/^[\w-]{11}$/.test(id) || !title || !Number.isFinite(published)) continue;
    if (link !== `${youtube}/watch?v=${id}`) continue;
    uploads.set(id, { id, title, published: new Date(published).toISOString() });
  }
  return [...uploads.values()].sort((a, b) => b.published.localeCompare(a.published));
}

async function latest(request) {
  for (const feed of feeds) {
    try {
      const res = await request(`${youtube}/feeds/videos.xml?${feed}`, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      const videos = readUploads(await res.text());
      if (videos.length) return videos;
    } catch {
      // Try the other YouTube feed before falling back to just the selected videos.
    }
  }
  return [];
}

async function selected(id, request) {
  // YouTube only returns the most recent 15 items in Atom. Older picks still have live metadata.
  const url = new URL(`${youtube}/oembed`);
  url.searchParams.set("url", `${youtube}/watch?v=${id}`);
  url.searchParams.set("format", "json");
  const res = await request(url.href, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) return;
  const { title } = await res.json();
  if (typeof title === "string" && title.trim()) return { id, title: title.trim(), published: null };
}

export async function getVideos(request = fetch) {
  const uploads = await latest(request);
  const featured = await Promise.all(picks.map(id =>
    uploads.find(video => video.id === id) ?? selected(id, request).catch(() => null)
  ));
  const videos = new Map();
  for (const video of [...uploads.slice(0, 2), ...featured, ...uploads.slice(2)]) {
    if (video) videos.set(video.id, video);
    if (videos.size === 5) break;
  }
  return [...videos.values()].map(video => ({
    ...video,
    url: `${youtube}/watch?v=${video.id}`,
    thumbnail: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
  }));
}
