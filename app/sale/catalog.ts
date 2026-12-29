import { sold } from "./sold.mjs";
const ikea = (slug: string) => "https://www.ikea.com/my/en/p/" + slug + "/";
type Photo = number | string;
export const photo = (id: Photo) => "/img/sale/" + id + ".webp";
export const price = (amount: number) => "RM " + amount.toLocaleString("en-MY");

export type Choice = { name: string; price: number; retail: number };
type Part = Choice & {
  photo: Photo;
  comparisons?: { label: string; price: number; url: string }[];
};
const panComparisons = [
  {
    label: "28 cm",
    price: 199,
    url: ikea("sensuell-frying-pan-stainless-steel-grey-70324553"),
  },
  {
    label: "24 cm",
    price: 179,
    url: ikea("sensuell-frying-pan-stainless-steel-grey-90324552"),
  },
];
export const sum = (list: Choice[], field: "price" | "retail" = "price") =>
  list.reduce((total, i) => total + i[field], 0);

function item(
  name: string,
  price: number,
  retail: number,
  photos: [Photo, string][],
  note: string,
  reference: string,
  url: string,
  estimated = false,
  parts: Part[] = [],
) {
  const listedParts = parts.map((part) => ({
    ...part,
    sold: sold[name] || sold[part.name],
  }));
  const remaining = listedParts.filter((part) => !part.sold);
  if (remaining.length) {
    price = sum(remaining);
    retail = sum(remaining, "retail");
  }
  return {
    name,
    sold: sold[name] || (parts.length > 0 && !remaining.length),
    price,
    retail,
    estimated,
    parts: listedParts,
    note,
    reference,
    url,
    photos: photos.map(([id]) => id),
    views: photos.map(([, label]) => label),
  };
}
export const singles = [
  item(
    "IKEA MARKUS chair",
    200,
    599,
    [
      ["markus", "Front"],
      [1088, "Backrest"],
    ],
    "Mesh back, headrest and extra lumbar cushion. Small scuff on the back.",
    "IKEA",
    ikea("markus-office-chair-vissle-dark-grey-50261151"),
  ),
  item(
    "IKEA GLADHÖJDEN desk",
    200,
    599,
    [
      [1056, "Standing height"],
      [1054, "Seated height"],
      ["top", "Tabletop"],
    ],
    "100 × 60 cm sit/stand desk with a light top and black frame. Desk only.",
    "IKEA, white version",
    ikea("gladhoejden-desk-sit-stand-white-60493952"),
    true,
  ),
  item(
    "Tefal multicooker",
    100,
    499,
    [
      [1061, "Front"],
      [1062, "Control panel"],
    ],
    "Home Chef Smart, 6 L. Pressure cook, steam or slow cook. Some marks on the front.",
    "Lionmas, CY601D",
    "https://www.lionmas.com.my/store/TEFAL-HOME-CHEF-SMART-MULTICOOKER-CY601D-p600011822",
  ),
  item(
    "PerySmith K2 Max",
    130,
    399,
    [
      ["vacuum", "Vacuum and nozzle"],
      [1060, "Stick vacuum"],
      ["floor-head", "Floor head"],
      ["nozzle", "Spare nozzle"],
    ],
    "Cordless vacuum with floor head and spare nozzle. Charger and battery life unconfirmed.",
    "Superbuy, K2 Max",
    "https://www.superbuy.my/shop/perysmith-cordless-stick-vacuum-cleaner-k2-max/p/454997",
  ),
];
function set(
  name: string,
  parts: Part[],
  photos: [Photo, string][],
  note: string,
  reference: string,
  url: string,
) {
  return item(
    name,
    sum(parts),
    sum(parts, "retail"),
    photos,
    note,
    reference,
    url,
    true,
    parts,
  );
}

export const sets = [
  set(
    "Kitchen starter set",
    [
      {
        name: "Lebensstil 1.7 L kettle",
        price: 50,
        retail: 275,
        photo: "kettle",
      },
      { name: "2-tier over-sink rack", price: 30, retail: 100, photo: 1068 },
      {
        name: "9-piece tableware set",
        price: 20,
        retail: 120,
        photo: "tableware",
      },
    ],
    [
      ["kitchen", "Complete set"],
      ["kettle", "Lebensstil kettle"],
      [1063, "Base and plug"],
      [1068, "Two-tier dish rack"],
      [1069, "Side baskets"],
      ["tableware", "Tableware and serving pieces"],
      [1070, "Dishes and glasses"],
      [1071, "IKEA stamp"],
      [1066, "Two-tier serving stand"],
      [1074, "IKEA KORKEN jar"],
    ],
    "Tableware includes three IKEA dishes, two dark plates, two glasses, a serving stand and an IKEA KORKEN jar. The stand has small marks and the kettle lid shows wear.",
    "Lebensstil kettle",
    "https://mytreats.maybank.com/my/lebensstil-kollektion-wifi-smart-jug-kettle-17l-lkab-1701wx/p/304615",
  ),
  set(
    "IKEA pans & utensils",
    [
      {
        name: "2 IKEA steel pans + lid",
        price: 40,
        retail: panComparisons.reduce((sum, pan) => sum + pan.price, 0),
        comparisons: panComparisons,
        photo: 1075,
      },
      { name: "Tefal wok + lid", price: 30, retail: 145, photo: "wok" },
      { name: "Saucepan + lid", price: 10, retail: 45, photo: "saucepan" },
      { name: "16 IKEA utensils", price: 20, retail: 50, photo: "utensils" },
    ],
    [
      ["pans-tools", "Cookware and utensils"],
      ["cookware", "Pans, wok, saucepan and lids"],
      [1075, "IKEA stainless steel pans and lid"],
      ["wok", "Tefal wok and lid"],
      ["saucepan", "Saucepan and lid"],
      [1073, "Tefal wok, saucepan and lids"],
      ["utensils", "All 16 utensils"],
      ["cutlery", "Cutlery and tools"],
      ["sieve", "Mesh sieve"],
      ["masher", "Potato masher"],
    ],
    "Includes cutlery, two spatulas, two strainers and a masher. Heat stains on the pans and scratches on the wok. IKEA SENSUELL prices are for comparison. Actual pan models and sizes unconfirmed.",
    "IKEA SENSUELL 28 cm",
    panComparisons[0].url,
  ),
  set(
    "BMI scale & mirror",
    [
      { name: "Decathlon BMI scale", price: 25, retail: 99, photo: 1085 },
      { name: "Framed mirror", price: 5, retail: 40, photo: 1065 },
    ],
    [
      ["scale-mirror", "Scale and mirror"],
      [1085, "Decathlon scale"],
      [1065, "Mirror frame"],
    ],
    "The scale measures body composition and BMI. The mirror’s reflection is masked for privacy.",
    "Decathlon body composition scale",
    "https://shopee.com.my/Decathlon-Fitness-Weighing-Scale-%28Glass-with-Impedance-Meter%29-Newfeel-i.476554380.8180859922",
  ),
];
export const items = [...singles, ...sets];
export const available = items.filter((item) => !item.sold);
export const separate = sum(available);
export const bundle = separate > 500 ? 500 : null;
export const pickupBy = "17 January";
export const retailTotal = sum(available, "retail");

export type Item = (typeof items)[number];
export const choicesFor = (item: Item): Choice[] =>
  item.sold
    ? []
    : item.parts.length
      ? item.parts.filter((part) => !part.sold)
      : [item];
export const everything = items.flatMap(choicesFor);

export function toggleChoices(chosen: Choice[], group: Choice[]) {
  const missing = group.filter((part) => !chosen.includes(part));
  return missing.length
    ? [...chosen, ...missing]
    : chosen.filter((part) => !group.includes(part));
}

export function quote(chosen: Choice[]) {
  const all = bundle !== null && chosen.length === everything.length;
  const total = all ? bundle : sum(chosen);
  const selection = all
    ? "all remaining items in the KL moving sale"
    : chosen.length === 1
      ? chosen[0].name
      : chosen
          .map((part) => "• " + part.name + " · " + price(part.price))
          .join("\n");
  const message = !chosen.length
    ? "Hi Rohan! I saw your KL moving sale. I’m interested in "
    : all || chosen.length === 1
      ? "Hi Rohan! I’m interested in " +
        selection +
        " for " +
        price(total) +
        ". Is it still available? When can I pick up in KL?"
      : "Hi Rohan! Are these available for pickup in KL?\n\n" +
        selection +
        "\n\nTotal " +
        price(total);
  return { all, total, message: encodeURIComponent(message) };
}

// 60123456789 reads as +60 12-345 6789
export const phoneLabel = (phone: string) =>
  "+" + phone.replace(/^60(\d\d)(\d{3,4})(\d{4})$/, "60 $1-$2 $3");
