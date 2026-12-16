const ikea = (slug: string) => "https://www.ikea.com/my/en/p/" + slug + "/";
function item(
  name: string,
  price: number,
  photos: number[],
  note: string,
  reference?: string,
  url?: string,
  retail?: number,
) {
  return {
    name,
    price,
    photos,
    note,
    reference: retail
      ? reference + " · RM " + retail + " list price"
      : reference,
    url,
    retail,
  };
}
export const photo = (id: number) => "/img/sale/" + id + ".webp";
export const cover = (id: number) =>
  id === 1072 || id === 1075 ? "/img/sale/" + id + "-cover.webp" : photo(id);
export const bundle = 1000;
export const items = [
  item(
    "IKEA MARKUS chair",
    350,
    [1052, 1088],
    "Mesh back and extra lumbar cushion. There’s a mark on the seat and a small scuff on the back.",
    "IKEA",
    ikea("markus-office-chair-vissle-dark-grey-50261151"),
    599,
  ),
  item(
    "IKEA GLADHÖJDEN desk",
    350,
    [1056, 1054],
    "100 × 60 cm sit/stand desk with a light top. Tripod and footrest excluded.",
    "IKEA, white version",
    ikea("gladhoejden-desk-sit-stand-white-60493952"),
    599,
  ),
  item(
    "PerySmith K2 Max",
    130,
    [1060],
    "Cordless stick vacuum with the extra nozzle pictured. Battery runtime and charger still to be confirmed.",
    "Superbuy, K2 Max",
    "https://www.superbuy.my/shop/perysmith-cordless-stick-vacuum-cleaner-k2-max/p/454997",
    399,
  ),
  item(
    "Digital scale",
    25,
    [1085],
    "Black glass platform with four metal sensors.",
  ),
  item(
    "Tefal multicooker",
    220,
    [1061, 1062],
    "Home Chef Smart, 6 L. Pressure cook, steam or slow cook. Some marks on the front.",
    "Lionmas, CY601D",
    "https://www.lionmas.com.my/store/TEFAL-HOME-CHEF-SMART-MULTICOOKER-CY601D-p600011822",
    499,
  ),
  item(
    "Lebensstil smart kettle",
    80,
    [1063],
    "Black 1.7 L kettle with touch controls. Visible wear along the lid.",
    "Maybank, LKAB-1701WX",
    "https://mytreats.maybank.com/my/lebensstil-kollektion-wifi-smart-jug-kettle-17l-lkab-1701wx/p/304615",
    275,
  ),
  item(
    "Wok and saucepan",
    70,
    [1072, 1073],
    "Tefal wok, a smaller saucepan and two glass lids. Some scratches inside the wok.",
  ),
  item(
    "Steel frying pans",
    30,
    [1075],
    "Two pans and one glass lid. Both pans have visible staining and scratches.",
  ),
  item(
    "Plates and glasses",
    40,
    [1070, 1071],
    "Three grey IKEA dishes, two dark plates and two tinted glasses. Price for all seven.",
    "GLADELIG plate · RM 19 each new",
    ikea("gladelig-plate-grey-90600757"),
  ),
  item(
    "Two-tier serving stand",
    25,
    [1066],
    "Dark green with a carrying handle. Small marks on both tiers.",
  ),
  item(
    "IKEA KORKEN jar",
    4,
    [1074],
    "Glass jar with a clip lid and seal.",
    "IKEA 0.5 L version · RM 8",
    ikea("korken-jar-with-lid-clear-glass-00213544"),
  ),
  item(
    "Framed mirror",
    20,
    [1065],
    "Corner protectors still on. Reflection masked for privacy.",
  ),
  item(
    "Over-sink dish rack",
    60,
    [1068, 1069],
    "Two tiers with hooks, side baskets and a cutlery holder.",
  ),
  item(
    "Cutlery and utensils",
    15,
    [1082],
    "Forks, spoons, two spatulas and a small tea strainer. The larger sieve is separate.",
  ),
  item(
    "Mesh sieve",
    8,
    [1080, 1078],
    "Long handle with two rests for a bowl.",
    "Similar IKEA IDEALISK · RM 15",
    ikea("idealisk-strainer-stainless-steel-90165968"),
  ),
  item(
    "Potato masher",
    4,
    [1084, 1083],
    "Metal handle and wire head.",
    "Similar IKEA KONCIS · RM 9",
    ikea("koncis-potato-masher-stainless-steel-90225953"),
  ),
];
