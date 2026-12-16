const ikea = (slug: string) => "https://www.ikea.com/my/en/p/" + slug + "/";
type Photo = number | string;
export const photo = (id: Photo) => "/img/sale/" + id + ".webp";
export const price = (amount: number) => "RM " + amount.toLocaleString("en-MY");
export const bundle = 1000;
function item(
  name: string,
  price: number,
  retail: number,
  photos: [Photo, string][],
  note: string,
  reference: string,
  url: string,
  estimated = false,
) {
  return {
    name,
    price,
    retail,
    estimated,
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
    350,
    599,
    [
      [1052, "Front"],
      [1088, "Backrest"],
    ],
    "Mesh back, headrest and extra lumbar cushion. There’s a mark on the seat and a small scuff on the back.",
    "IKEA",
    ikea("markus-office-chair-vissle-dark-grey-50261151"),
  ),
  item(
    "IKEA GLADHÖJDEN desk",
    350,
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
    220,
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
export const sets = [
  item(
    "Kitchen starter set",
    190,
    495,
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
    "Lebensstil 1.7 L kettle, over-sink rack, three IKEA dishes, two dark plates, two glasses, serving stand and IKEA KORKEN jar. Wear on the kettle lid and small marks on the stand.",
    "Lebensstil kettle",
    "https://mytreats.maybank.com/my/lebensstil-kollektion-wifi-smart-jug-kettle-17l-lkab-1701wx/p/304615",
    true,
  ),
  item(
    "IKEA pans & utensils",
    150,
    400,
    [
      ["pans-tools", "Cookware and utensils"],
      ["cookware", "Pans, wok, saucepan and lids"],
      [1075, "IKEA stainless steel pans and lid"],
      [1073, "Tefal wok, saucepan and lids"],
      ["utensils", "All 16 utensils"],
      ["cutlery", "Cutlery and tools"],
      ["sieve", "Mesh sieve"],
      ["masher", "Potato masher"],
    ],
    "Two IKEA stainless steel pans, a Tefal wok, a saucepan, three glass lids and 16 IKEA utensils including cutlery, a sieve and a masher. The pans have heat marks and staining. The wok has scratches.",
    "Similar IKEA stainless steel pans",
    "https://www.ikea.com/my/en/cat/frying-pans-20630/f/stainless-steel-frying-pans-f-materials--32461/",
    true,
  ),
  item(
    "BMI scale & mirror",
    50,
    139,
    [
      ["scale-mirror", "Scale and mirror"],
      [1085, "Decathlon scale"],
      [1065, "Mirror frame"],
    ],
    "Decathlon body composition scale with BMI and a dark framed mirror. The reflection is masked for privacy.",
    "Decathlon body composition scale",
    "https://shopee.com.my/Decathlon-Fitness-Weighing-Scale-%28Glass-with-Impedance-Meter%29-Newfeel-i.476554380.8180859922",
    true,
  ),
];
export const items = [...singles, ...sets];
export const sum = (list: typeof items, field: "price" | "retail" = "price") =>
  list.reduce((total, i) => total + i[field], 0);
export const separate = sum(items);
export const retailTotal = sum(items, "retail");
