import { database } from "../../lib/db";
import { logMarkdown } from "../../live-log/render.mjs";
import { readEntries } from "../../live-log/store.mjs";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return new Response(logMarkdown(await readEntries(database(), "founder"), "founder"), { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-store", link: '<https://rohanbalkondekar.com/founder-notes>; rel="canonical"' } }); }
  catch (error) { console.error("founder-notes.md: data unavailable", error); return new Response("# Founder notes\n\nLive data is unavailable right now.\n", { status: 503, headers: { "content-type": "text/markdown; charset=utf-8" } }); }
}
