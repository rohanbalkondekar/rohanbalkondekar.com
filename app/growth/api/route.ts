import { database } from "../../../lib/db";
import { authorized, load, save, schema } from "../../../growth/store.mjs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function GET() {
  try {
    return reply(await load(database()));
  } catch {
    return reply({ error: "Growth figures are temporarily unavailable." }, 503);
  }
}

export async function POST(request: Request) {
  if (!authorized(request)) return reply({ error: "Key required." }, 401);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return reply({ error: "Expected JSON." }, 415);
  const body = await request.text();
  if (body.length > 500000) return reply({ error: "Snapshot too large." }, 413);
  let parsed;
  try {
    parsed = schema.safeParse(JSON.parse(body));
  } catch {
    return reply({ error: "Invalid JSON." }, 400);
  }
  if (
    !parsed.success ||
    Date.parse(parsed.data.updatedAt) > Date.now() + 60_000
  )
    return reply({ error: "Invalid growth snapshot." }, 400);
  try {
    if (!(await save(database(), parsed.data)))
      return reply({ error: "A newer snapshot already exists." }, 409);
    return reply({ updatedAt: parsed.data.updatedAt });
  } catch {
    return reply({ error: "Unable to save the snapshot." }, 503);
  }
}
