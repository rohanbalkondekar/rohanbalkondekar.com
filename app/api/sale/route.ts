import { items, bundle, photo } from "../../sale/catalog";
export function GET() {
  return Response.json({
    currency: "MYR",
    bundle,
    items: items.map((item) => ({
      ...item,
      photos: item.photos.map(photo),
    })),
  });
}
