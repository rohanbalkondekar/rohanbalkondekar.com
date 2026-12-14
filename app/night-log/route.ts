import { signedIn } from "../../live-log/auth.mjs";
import { database } from "../../lib/db";
import { renderPage } from "../../live-log/render.mjs";
import { readEntries } from "../../live-log/store.mjs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const owner = await signedIn(request, database).catch(() => false);
  let html: string;
  try { html = renderPage(await readEntries(database(), "night"), { owner, log: "night" }); }
  catch (error) { console.error("night-log: data unavailable", error); html = renderPage([], { stale: true, owner, log: "night" }); }
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
