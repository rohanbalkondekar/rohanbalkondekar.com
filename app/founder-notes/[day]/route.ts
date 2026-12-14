import { database } from "../../../lib/db";
import { noteMarkdown, renderNote } from "../../../founder/render.mjs";
import { readNote } from "../../../founder/store.mjs";
export const dynamic = "force-dynamic";
// Each note is served as HTML at /founder-notes/<YYYY-MM-DD> and as Markdown at /founder-notes/<YYYY-MM-DD>.md.
export async function GET(_request: Request, { params }: { params: Promise<{ day: string }> }) {
  const [, day, md] = (await params).day.match(/^(\d{4}-\d{2}-\d{2})(\.md)?$/) ?? [];
  if (!day) return new Response("Not found", { status: 404 });
  let found;
  try { found = await readNote(database(), day); }
  catch (error) { console.error("founder-notes: data unavailable", error); return new Response("Live data is unavailable right now.", { status: 503, headers: { "cache-control": "no-store" } }); }
  const { note, newer, older } = found;
  if (!note) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  return md
    ? new Response(noteMarkdown(note), { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-store", link: `<https://rohanbalkondekar.com/founder-notes/${day}>; rel="canonical"` } })
    : new Response(renderNote(note, { newer, older }), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
