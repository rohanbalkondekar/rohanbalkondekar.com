import { database } from "../../lib/db";
import { notesMarkdown } from "../../founder/render.mjs";
import { readNotes } from "../../founder/store.mjs";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return new Response(notesMarkdown(await readNotes(database())), { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-store", link: '<https://rohanbalkondekar.com/founder-notes>; rel="canonical"' } }); }
  catch (error) { console.error("founder-notes.md: data unavailable", error); return new Response("# Founder notes\n\nLive data is unavailable right now.\n", { status: 503, headers: { "content-type": "text/markdown; charset=utf-8" } }); }
}
