import { database } from "../../lib/db";
import { load } from "../../growth/store.mjs";
import { page } from "../../growth/render.mjs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return new Response(page(await load(database())), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch {
    return new Response("Growth figures are temporarily unavailable.", {
      status: 503,
      headers: { "cache-control": "no-store" },
    });
  }
}
