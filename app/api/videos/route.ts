import { getVideos } from "../../../lib/videos.mjs";

export async function GET() {
  const videos = await getVideos();
  if (!videos.length) {
    return Response.json({ videos }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ videos }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=600, stale-while-revalidate=3600" },
  });
}
