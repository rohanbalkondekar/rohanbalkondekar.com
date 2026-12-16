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
  item(
    "Decathlon BMI scale",
    40,
    79,
    [[1085, "Glass platform"]],
    "Shows weight and BMI. Also estimates body fat, muscle, bone and water mass.",
    "Decathlon, glass body composition scale",
    "https://shopee.com.my/Decathlon-Fitness-Weighing-Scale-%28Glass-with-Impedance-Meter%29-Newfeel-i.476554380.8180859922",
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
    "Lebensstil smart kettle",
    80,
    275,
    [
      ["kettle", "Front"],
      [1063, "Base and plug"],
    ],
    "Black 1.7 L kettle with touch controls. Visible wear along the lid.",
    "Maybank, LKAB-1701WX",
    "https://mytreats.maybank.com/my/lebensstil-kollektion-wifi-smart-jug-kettle-17l-lkab-1701wx/p/304615",
  ),
  item(
    "Over-sink dish rack",
    60,
    100,
    [
      [1068, "Front"],
      [1069, "Side view"],
    ],
    "Two tiers with hooks, side baskets and a cutlery holder.",
    "VR DIY, similar two-tier rack",
    "https://vrdiy.com.my/product/65cm-2layers-stainless-steel-black-over-sink-dish-drying-rack-for-single-bowl-kitchen/",
    true,
  ),
  item(
    "Framed mirror",
    20,
    60,
    [[1065, "Frame"]],
    "Dark textured frame with corner protectors. Reflection masked for privacy.",
    "HomePro, similar mirror",
    "https://www.homepro.com.my/p/1073966",
    true,
  ),
];
export const sets = [
  item(
    "7-piece cookware set",
    100,
    340,
    [
      ["cookware", "Full set"],
      [1073, "Wok, saucepan and lids"],
      [1075, "Steel pans and lid"],
    ],
    "Tefal wok, saucepan, two stainless steel frying pans and three glass lids. The wok has scratches. Both steel pans have marks and staining.",
    "Comparable Tefal wok",
    "https://www.tefal.com.my/products/cook-clean-wokpan-with-lid-28-cm",
    true,
  ),
  item(
    "9-piece tableware set",
    65,
    120,
    [
      ["tableware", "Full set"],
      [1070, "Dishes and glasses"],
      [1066, "Two-tier stand"],
      [1074, "Clip-top jar"],
      [1071, "IKEA stamp"],
    ],
    "Three grey IKEA dishes, two dark plates, two tinted glasses, a two-tier serving stand and an IKEA KORKEN jar. Small marks on the stand.",
    "IKEA GLADELIG dishes",
    ikea("gladelig-plate-grey-90600757"),
    true,
  ),
  item(
    "16-piece utensil set",
    25,
    45,
    [
      ["utensils", "Full set"],
      ["cutlery", "Cutlery and tools"],
      ["sieve", "Mesh sieve"],
      ["masher", "Potato masher"],
    ],
    "Eight spoons, three forks, two spatulas, a tea strainer, a mesh sieve and a potato masher.",
    "Comparable IKEA cutlery",
    ikea("mopsig-12-piece-cutlery-set-30377911"),
    true,
  ),
];
export const items = [...singles, ...sets];
export const sum = (list: typeof items, field: "price" | "retail" = "price") =>
  list.reduce((total, i) => total + i[field], 0);
export const separate = sum(items);
export const retailTotal = sum(items, "retail");
