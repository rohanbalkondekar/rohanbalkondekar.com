import { ownerKey, sameOrigin, signedIn } from "../live-log/auth.mjs";
import { database } from "./db";
import { appendThought, editEntry, readEntries, saveImage, ValidationError, whereFrom } from "../live-log/store.mjs";
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
// Where the owner is writing from (see whereFrom in live-log/store.mjs).
function where(request: Request, timeZone: unknown) {
  return whereFrom((name: string) => { try { return decodeURIComponent(request.headers.get(name) ?? ""); } catch { return ""; } }, timeZone);
}
type Payload = { id?: string; body?: unknown; timeZone?: unknown; type?: unknown; image?: unknown };
async function write(request: Request, action: (body: Payload) => Promise<unknown>) {
  try {
    if (!ownerKey(request) && !(sameOrigin(request) && await signedIn(request, database))) {
      return reply({ error: "Sign in to write." }, 401);
    }
  } catch { return reply({ error: "Could not verify your session." }, 503); }
  let body;
  try { body = await request.json(); } catch { return reply({ error: "Invalid JSON." }, 400); }
  try { return reply({ saved: await action(body ?? {}) }); }
  catch (error) {
    if (error instanceof ValidationError) return reply({ error: error.message }, 400);
    console.error("log api: write failed", error);
    return reply({ error: "Database unavailable; nothing was changed." }, 503);
  }
}
// The read and write handlers of one log ('live' or 'night'). PUT stores an image and returns its URL for the entry text.
export function logApi(log: string) {
  return {
    async GET() {
      try { return reply({ entries: await readEntries(database(), log) }); }
      catch (error) { console.error(`${log}-log api: read failed`, error); return reply({ error: "Live data unavailable." }, 503); }
    },
    POST: (request: Request) => write(request, ({ body, timeZone }) => appendThought(database(), body, where(request, timeZone), log)),
    PATCH: (request: Request) => write(request, ({ id, body, timeZone }) => editEntry(database(), String(id ?? ""), body, where(request, timeZone), log)),
    PUT: (request: Request) => write(request, ({ type, image }) => saveImage(database(), String(type ?? ""), image)),
  };
}
