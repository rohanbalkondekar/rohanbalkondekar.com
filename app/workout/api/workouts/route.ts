import { database } from "../../../../lib/db";
import { ownerKey, sameOrigin, signedIn } from "../../../../live-log/auth.mjs";
import { read, sync } from "../../../../workout/store.mjs";
export const dynamic = "force-dynamic";
// Local development shares the hosted database, so it keeps its records apart from the real history.
const owner = process.env.NODE_ENV === "production" ? "rohan" : "rohan-dev";
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
async function handle(request: Request, writing: boolean) {
  try {
    if (!ownerKey(request) && !((!writing || sameOrigin(request)) && await signedIn(request, database))) return reply({ error: "Sign in to sync your workouts." }, 401);
    if (!writing) return reply(await read(database(), owner));
    const text = await request.text();
    if (text.length > 4_000_000) return reply({ error: "Too much at once." }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return reply({ error: "Invalid JSON." }, 400); }
    if (!body || typeof body !== "object" || (body.sessions !== undefined && !Array.isArray(body.sessions))) return reply({ error: "Expected { sessions, draft }." }, 400);
    return reply(await sync(database(), owner, body));
  } catch (error) {
    console.error("workout api: failed", error);
    return reply({ error: "Database unavailable; nothing was lost on your device." }, 503);
  }
}
export const GET = (request: Request) => handle(request, false);
export const POST = (request: Request) => handle(request, true);
