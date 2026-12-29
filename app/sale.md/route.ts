import {
  items,
  bundle,
  pickupBy,
  price,
  separate,
  retailTotal,
} from "../sale/catalog";
export function GET() {
  return new Response(
    [
      "# Kuala Lumpur moving sale",
      "> Site index [llms.txt](https://rohanbalkondekar.com/llms.txt)",
      "Pickup in Kuala Lumpur by " +
        pickupBy +
        ". " +
        (bundle
          ? "All available items for **" + price(bundle) + "** or "
          : "") +
        price(separate) +
        " separately. Estimated cost new is " +
        price(retailTotal) +
        ". Contact Rohan through the [sale page](/sale).",
      ...items.map((i) =>
        i.sold
          ? "## " + i.name + " — Sold"
          : "## " +
            i.name +
            " — " +
            price(i.price) +
            "\n\n" +
            i.note +
            "\n\n" +
            (i.parts.length
              ? "Available separately\n\n" +
                i.parts
                  .map((part) =>
                    part.sold
                      ? "- " + part.name + " — Sold"
                      : "- " +
                        part.name +
                        " · " +
                        price(part.price) +
                        " (est. new " +
                        price(part.retail) +
                        ")" +
                        (part.comparisons
                          ?.map(
                            (ref) =>
                              ` · [${ref.label} ${price(ref.price)}](${ref.url})`,
                          )
                          .join("") ?? ""),
                  )
                  .join("\n") +
                "\n\n"
              : "") +
            (i.estimated ? "Estimated new price " : "List price ") +
            price(i.retail) +
            (i.parts.some((part) => part.comparisons)
              ? "."
              : (i.parts.length ? ". Sample item [" : ". [") +
                i.reference +
                "](" +
                i.url +
                ")."),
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
