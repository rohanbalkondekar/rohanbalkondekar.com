import test from "node:test";
import assert from "node:assert/strict";
import { videos } from "../lib/videos.mjs";

test("four different videos, each with a one-line title, a length and a date", () => {
  assert.equal(new Set(videos.map(v => v.id)).size, 4);
  for (const { title, length, date } of videos) {
    assert.ok(title && title.length <= 30, title);
    assert.match(length, /^\d+:\d\d$/);
    assert.ok(Date.parse(date), date);
  }
});
