import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { themeIcon, themeIconCss } from "../lib/theme.mjs";

test("the shared theme icon matches the homepage", async () => {
  const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(home.includes(themeIcon));
  assert.ok(home.includes(themeIconCss));
});
