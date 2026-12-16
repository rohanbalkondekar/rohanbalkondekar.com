import { items, bundle } from "../sale/catalog";
export function GET() {
  return new Response(
    [
      "# Kuala Lumpur moving sale",
      "> Site index [llms.txt](https://rohanbalkondekar.com/llms.txt)",
      "Self-collection in Kuala Lumpur. All items together for RM " +
        bundle +
        ". Contact Rohan through the [sale page](/sale).",
      ...items.map(
        (i) =>
          "## " +
          i.name +
          " — RM " +
          i.price +
          "\n\n" +
          i.note +
          (i.url ? " [" + i.reference + "](" + i.url + ")" : ""),
      ),
    ].join("\n\n"),
    {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Link: '<https://rohanbalkondekar.com/sale>; rel="canonical"',
      },
    },
  );
}
