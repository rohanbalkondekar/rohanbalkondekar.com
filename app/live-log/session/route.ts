import { database } from "../../../lib/db";
import { session } from "../../../live-log/auth.mjs";

async function handle(request: Request) {
  try { return await session(request, database); }
  catch (error) {
    console.error("Journal session unavailable", error instanceof Error ? error.name : "Unknown error");
    return new Response(null, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
export { handle as POST, handle as DELETE };
