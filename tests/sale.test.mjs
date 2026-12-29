import test from "node:test";
import assert from "node:assert/strict";
import { sold } from "../app/sale/sold.mjs";

// Keep pricing fixtures independent of the live inventory.
const inventory = { ...sold };
for (const name in sold) sold[name] = false;
const {
  choicesFor,
  everything,
  items,
  phoneLabel,
  quote,
  sets,
  singles,
  sum,
  toggleChoices,
} = await import("../app/sale/catalog.ts");
Object.assign(sold, inventory);

test("every listing has a sale switch", () => {
  assert.deepEqual(
    Object.keys(sold),
    items.flatMap((i) => [i.name, ...i.parts.map((p) => p.name)]),
  );
});

test("sold items are excluded from sets, quotes and bundle savings", async () => {
  for (const name in sold) sold[name] = name === "PerySmith K2 Max";
  const sale = await import("../app/sale/catalog.ts?vacuum");
  assert.deepEqual(sale.choicesFor(sale.singles[3]), []);
  assert.equal(sale.separate, 730);
  assert.equal(sale.retailTotal, 2949);
  assert.equal(sale.quote(sale.everything).total, 500);
  sold["IKEA MARKUS chair"] = true;
  sold["IKEA GLADHÖJDEN desk"] = sold["Framed mirror"] = true;
  const partial = await import("../app/sale/catalog.ts?partial");
  assert.equal(partial.sets[2].price, 25);
  assert.equal(partial.bundle, null);
  assert.equal(partial.quote(partial.everything).total, 325);
  assert.doesNotMatch(
    decodeURIComponent(partial.quote(partial.everything).message),
    /mirror|MARKUS|GLADHÖJDEN|PerySmith/,
  );
  Object.assign(sold, inventory);
});

test("set components account for the whole price and link to a photo in the gallery", () => {
  for (const set of sets) {
    for (const part of set.parts)
      assert.ok(set.photos.includes(part.photo), part.name);
    assert.equal(sum(set.parts), set.price);
    assert.equal(sum(set.parts, "retail"), set.retail);
  }
  assert.equal(sum(everything), 860);
  assert.equal(sum(everything, "retail"), 3348);
});

test("pan estimate counts each comparison once, without changing the asking price", () => {
  const cookware = sets[1];
  const pans = cookware.parts[0];
  assert.deepEqual(
    pans.comparisons.map(({ label, price }) => [label, price]),
    [
      ["28 cm", 199],
      ["24 cm", 179],
    ],
  );
  assert.equal(pans.retail, 378);
  assert.equal(cookware.retail, 618);
  assert.equal(quote([pans]).total, 40);
  assert.equal(quote(cookware.parts).total, 100);
});

test("completing a partial set does not charge for existing picks twice", () => {
  const [kitchen] = sets;
  const [kettle, rack] = kitchen.parts;
  const [chair] = singles;
  const complete = toggleChoices([chair, rack], choicesFor(kitchen));
  assert.equal(quote(complete).total, 300);
  assert.equal(complete.filter((item) => item === rack).length, 1);
  assert.deepEqual(toggleChoices(complete, kitchen.parts), [chair]);
  const partial = toggleChoices(complete, [kettle]);
  const { total, message } = quote(partial);
  assert.equal(total, 250);
  assert.match(decodeURIComponent(message), /2-tier over-sink rack · RM 30/);
  assert.match(decodeURIComponent(message), /Total RM 250/);
  assert.doesNotMatch(
    decodeURIComponent(message),
    /kettle|Kitchen starter set/,
  );
  assert.match(
    decodeURIComponent(quote([kettle]).message),
    /Lebensstil 1.7 L kettle for RM 50/,
  );
});

test("individual and set selections earn the same buy-all price", () => {
  const picked = items.reduce(
    (cart, item) => toggleChoices(cart, choicesFor(item)),
    [],
  );
  assert.deepEqual(quote(picked), quote(everything));
  assert.equal(quote(picked).total, 500);
  const withoutMirror = toggleChoices(picked, [sets[2].parts[1]]);
  assert.equal(quote(withoutMirror).all, false);
  assert.equal(quote(withoutMirror).total, 855);
});

test("visitors can write on WhatsApp before they pick anything", () => {
  assert.equal(phoneLabel("60123456789"), "+60 12-345 6789");
  assert.equal(phoneLabel("601123456789"), "+60 11-2345 6789");
  assert.equal(phoneLabel("14155550100"), "+14155550100");
  const message = decodeURIComponent(quote([]).message);
  assert.match(message, /moving sale/);
  assert.doesNotMatch(message, /RM|Total/);
});
