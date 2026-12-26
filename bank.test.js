import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const bank = JSON.parse(
  readFileSync("src/bank.json", "utf8").replace(/^\uFEFF/, ""),
);
const tests = bank.filter((x) => x.o);

test("ID, answers, topics and exam pool", () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  assert.equal(
    new Set(tests.map((q) => q.s.toLowerCase().trim())).size,
    tests.length,
  );
  assert.equal(new Set(tests.map((q) => q.t)).size, 9);
  assert.ok(tests.filter((x) => x.exam).length >= 30);
  for (const q of tests) {
    assert.ok(q.s.trim() && q.o.length >= 3 && q.a.length > 0, q.id);
    assert.ok(
      q.a.every((i) => Number.isInteger(i) && i >= 0 && i < q.o.length),
      q.id,
    );
    assert.equal(new Set(q.a).size, q.a.length);
    assert.ok(!q.exam || !q.m, q.id);
    assert.ok(q.m || q.a.length === 1, q.id);
    if (q.e) assert.equal(new URL(q.url).protocol, "https:");
  }
});

test("Every case has an answer and every photo has a card", () => {
  const photos = readdirSync("src/photos");
  for (const q of bank.filter((x) => !x.o)) {
    assert.equal(q.a.length, q.name ? 3 : 1);
    assert.ok(q.a.every((s) => s.trim()));
    if (q.img)
      assert.ok(
        photos.some((f) => f.startsWith("image" + q.img + ".")),
        q.id,
      );
  }
  assert.equal(photos.length, bank.filter((q) => q.img).length);
});
