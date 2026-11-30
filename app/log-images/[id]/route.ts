import { database } from "../../../lib/db";
import { readImage } from "../../../live-log/store.mjs";
export const dynamic = "force-dynamic";
// Images attached to live-log and night-log entries. An image never changes once stored, so browsers may cache it for good.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = await readImage(database(), (await params).id).catch(() => null);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image.data), { headers: { "content-type": image.type, "cache-control": "public, max-age=31536000, immutable" } });
}
