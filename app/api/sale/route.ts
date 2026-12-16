import {
  items,
  bundle,
  photo,
  separate,
  retailTotal,
} from "../../sale/catalog";
export function GET() {
  return Response.json({
    currency: "MYR",
    bundle,
    separate,
    estimatedRetail: retailTotal,
    items: items.map((item) => ({
      ...item,
      photos: item.photos.map(photo),
      parts: item.parts.map((part) => ({
        ...part,
        photo: photo(part.photo),
        estimated: true,
      })),
    })),
  });
}
