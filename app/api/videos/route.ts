import { videos } from "../../../lib/videos.mjs";

export async function GET() {
  return Response.json({ videos }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=600, stale-while-revalidate=3600" },
  });
}
