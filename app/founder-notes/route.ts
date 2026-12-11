import { database } from "../../lib/db";
import { renderPage } from "../../founder/render.mjs";
import { readNotes } from "../../founder/store.mjs";
export const dynamic = "force-dynamic";
export async function GET() {
  let html: string;
  try { html = renderPage(await readNotes(database())); }
  catch (error) { console.error("founder-notes: data unavailable", error); html = renderPage([], { stale: true }); }
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
