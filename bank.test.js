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
  assert.equal(new Set(tests.map((q) => q.t)).size, 10);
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
test("New material has a source, distinct options and unambiguous keys", () => {
  const update = bank.filter((x) => x.edition >= 2);
  assert.ok(update.length > 0);
  for (const q of update) {
    assert.equal(new URL(q.url).protocol, "https:", q.id);
    if (!q.o) continue;
    assert.equal(q.m, q.a.length > 1, q.id);
    if (q.id === "Т1073") assert.deepEqual(q.a, [0, 1, 2, 3]);
    else if (q.id === "Т0853") assert.deepEqual(q.a, [0, 1, 2, 3, 4]);
    else assert.ok(q.a.length < q.o.length, q.id);
    assert.equal(
      new Set(q.o.map((x) => x.trim().toLowerCase())).size,
      q.o.length,
      q.id,
    );
    assert.ok(q.t >= 0 && q.t < 10);
    if (q.fig) assert.equal(q.fig.length, q.o.length);
  }
  assert.equal(update.filter((q) => q.fig).length, 4);
  assert.ok(bank.filter((q) => q.img && !q.extra).length >= 17);
});

test("Edition 3 provenance and exam eligibility", () => {
  const restored = tests.filter((q) => q.edition === 3);
  assert.equal(restored.length, 84);
  assert.equal(restored.filter((q) => q.t === 9).length, 45);
  for (const q of restored) {
    assert.match(q.loc, /^И[0-9]{2}/);
    assert.ok(
      !/[\uE000-\uF8FF\uFFFE*]|Отзыв/.test([q.s, ...q.o].join(" ")),
      q.id,
    );
  }
  assert.ok(
    bank.filter((q) => q.name && !q.extra).every((q) => q.name === q.a[0]),
  );
});

test("Edition 4 retains source locations and single-choice exam tickets", () => {
  const restored = tests.filter((q) => q.edition === 4);
  assert.equal(restored.length, 17);
  for (const q of restored) {
    assert.match(q.loc, /^И[0-9]{2}/);
    assert.ok(q.e?.trim());
    assert.ok(
      !/[\uE000-\uF8FF\uFFFE*]|Отзыв/.test([q.s, ...q.o].join(" ")),
      q.id,
    );
  }
});

test("Edition 5 has sourced questions and separate, non-exam recall items", () => {
  const update = bank.filter((q) => q.edition === 5);
  const study = bank.filter((q) => q.o || q.recall);
  assert.equal(study.length, 1112);
  assert.equal(
    new Set(
      study.map((q) =>
        q.s
          .toLowerCase()
          .replace(/ё/g, "е")
          .replace(/[^а-яa-z0-9]/g, ""),
      ),
    ).size,
    study.length,
  );
  assert.equal(update.length, 43);
  assert.equal(update.filter((q) => q.o).length, 40);
  assert.equal(update.filter((q) => q.exam).length, 12);
  for (const q of update) {
    assert.match(q.loc, /^И[0-9]{2}/);
    assert.ok(q.e?.trim() && q.s.trim(), q.id);
    assert.ok(
      !/[\uE000-\uF8FF\uFFFE*]|Отзыв/.test([q.s, ...(q.o || q.a)].join(" ")),
      q.id,
    );
    if (!q.o) {
      assert.ok(q.recall && !q.exam && !q.m, q.id);
      assert.equal(q.a.length, 1);
      assert.ok(q.a[0].trim());
    }
  }
  assert.equal(tests.length, 1109);
  assert.equal(tests.filter((q) => q.exam).length, 447);
});
