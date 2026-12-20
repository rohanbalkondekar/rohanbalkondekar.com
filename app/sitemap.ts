import type { MetadataRoute } from "next";
import { listPosts } from "../blog/posts.mjs";
import { readNoteDates } from "../founder/store.mjs";
import { database } from "../lib/db";
// Founder notes are added daily without a deploy, so the sitemap is built per request.
export const dynamic = "force-dynamic";
const site = "https://rohanbalkondekar.com";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await listPosts();
  const notes = await Promise.resolve().then(() => readNoteDates(database())).catch(error => { console.error("sitemap: founder notes unavailable", error); return []; });
  return [
    { url: `${site}/sale` },
    { url: `${site}/`, lastModified: "2026-12-18" },
    { url: `${site}/writing`, lastModified: posts[0]?.date },
    ...posts.map(post => ({ url: `${site}/writing/${post.slug}`, lastModified: post.date })),
    { url: `${site}/live-log` },
    { url: `${site}/growth` },
    { url: `${site}/founder-notes`, lastModified: notes.map(note => note.updatedAt).sort().at(-1) },
    ...notes.map(note => ({ url: `${site}/founder-notes/${note.day}`, lastModified: note.updatedAt })),
    { url: `${site}/agent-log` },
    { url: `${site}/rejections` },
  ];
}
