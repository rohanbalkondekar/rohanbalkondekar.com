import { database } from "../../lib/db";
import { load } from "../../growth/store.mjs";
import { markdown } from "../../growth/render.mjs";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = {
    "content-type": "text/markdown; charset=utf-8",
    "cache-control": "no-store",
    link: '<https://rohanbalkondekar.com/growth>; rel="canonical"',
  };
  try {
    return new Response(markdown(await load(database())), { headers });
  } catch {
    return new Response(
      "# Growth\n\nGrowth figures are temporarily unavailable.",
      { status: 503, headers },
    );
  }
}
