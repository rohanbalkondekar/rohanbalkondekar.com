import { createHash, timingSafeEqual } from "node:crypto";
import { database } from "../../../lib/db";
import { ValidationError } from "../../../live-log/store.mjs";
import { deleteNote, readNotes, saveNote } from "../../../founder/store.mjs";
export const dynamic = "force-dynamic";
// SHA-256 of the owner key (same as the live log) and of the agent key, which can only save a day, never delete.
const OWNER = "6e0a7215481d19802453747c359ca3b9b1afbdad082cbac137ba2ed089a51a22";
const AGENT = "44e32606619bd6011cb453893bb0622c9e1c1d0542960fb44286d953b33eb2cb";
function role(request: Request) {
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (given.length < 32) return null;
  const hash = createHash("sha256").update(given).digest();
  return timingSafeEqual(hash, Buffer.from(OWNER, "hex")) ? "owner" : timingSafeEqual(hash, Buffer.from(AGENT, "hex")) ? "agent" : null;
}
const reply = (body: unknown, status = 200, cache = "no-store") => Response.json(body, { status, headers: { "cache-control": cache } });
async function write(request: Request, allowed: string[], action: (body: Record<string, unknown>) => Promise<unknown>) {
  if (!allowed.includes(role(request) ?? "")) return reply({ error: "Key required." }, 401);
  let body;
  try { body = await request.json(); } catch { return reply({ error: "Invalid JSON." }, 400); }
  try { return reply({ saved: await action(body ?? {}) }); }
  catch (error) {
    if (error instanceof ValidationError) return reply({ error: error.message }, 400);
    console.error("founder-notes api: write failed", error);
    return reply({ error: "Database unavailable; nothing was changed." }, 503);
  }
}
// GET ?limit=3 serves the /writing preview; the CDN may cache it for a minute.
export async function GET(request: Request) {
  const limit = Math.min(Math.max(Number(new URL(request.url).searchParams.get("limit")) || 1000, 1), 1000);
  try { return reply({ notes: await readNotes(database(), limit) }, 200, "public, s-maxage=60, stale-while-revalidate=600"); }
  catch (error) { console.error("founder-notes api: read failed", error); return reply({ error: "Live data unavailable." }, 503); }
}
// Save a day: { day?: "YYYY-MM-DD" (default today in timeZone), title, body, timeZone }. Saving the same day again replaces it.
export const POST = (request: Request) => write(request, ["owner", "agent"], body => saveNote(database(), body));
export const DELETE = (request: Request) => write(request, ["owner"], ({ day }) => deleteNote(database(), String(day ?? "")));
