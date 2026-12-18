import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DomUtils, parseDocument } from "htmlparser2";

const page = parseDocument(readFileSync(new URL("../index.html", import.meta.url), "utf8"));
const byId = id => DomUtils.getElementById(id, page);
const links = element => DomUtils.getElementsByTagName("a", element).map(a => a.attribs.href);
const profile = DomUtils.getElementsByTagName("script", page)
  .filter(script => script.attribs.type === "application/ld+json")
  .map(script => JSON.parse(DomUtils.textContent(script)))
  .find(data => data.mainEntity?.["@type"] === "Person").mainEntity;

test("profile links are visible and the phone menu does not repeat the personal Instagram", () => {
  const destinations = links(page);
  for (const url of profile.sameAs) assert.ok(destinations.includes(url), url);
  assert.equal(destinations.filter(url => url === "https://www.instagram.com/rohanbalkondekar/").length, 1);
  assert.equal(links(byId("contact")).some(url => url?.includes("instagram.com")), false);
  const footer = links(DomUtils.getElementsByTagName("footer", page)[0]);
  for (const host of ["huggingface.co", "medium.com", "venturebeat.com"]) {
    assert.ok(footer.some(url => new URL(url, "https://rohanbalkondekar.com").hostname === host), host);
  }
});

test("the email panel, both compose links and the profile use the same address", () => {
  const panel = byId("email-panel");
  const address = DomUtils.textContent(byId("email-address"));
  assert.equal(address, "rohan@vibegrow.io");
  assert.equal(profile.email, "mailto:" + address);
  const destinations = links(panel);
  assert.ok(destinations.includes(profile.email));
  const gmail = new URL(destinations.find(url => url.startsWith("https://mail.google.com/")));
  assert.equal(gmail.searchParams.get("to"), address);
  assert.ok(DomUtils.getElementsByTagName("button", page).some(button => button.attribs.popovertarget === panel.attribs.id));
});
