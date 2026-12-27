import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { retireCases } from "./src/retire.js";
const cases = JSON.parse(readFileSync("src/bank.json", "utf8")).filter((q) =>
  q.id.startsWith("З"),
);
test("Case sources and separate exam pool", () => {
  assert.equal(cases.length, 176);
  assert.equal(cases.filter((x) => !x.partial).length, 100);
  assert.equal(
    new Set(cases.map((q) => q.s.toLowerCase().replace(/[^а-яa-z0-9]/g, "")))
      .size,
    176,
  );
  const ids = new Set(cases.map((q) => q.id));
  for (let i = 12; i <= 20; i++) assert(!ids.has("З" + i));
  const added = cases.filter((x) => x.edition === 6);
  assert.equal(added.length, 118);
  assert.equal(new Set(added.map((x) => x.group)).size, 118);
  for (const q of added) {
    assert.match(q.loc, /^И\d+ с\. \d+ №/);
    assert.doesNotMatch(q.s, /Эталон ответа|Ответ:|\uFFFE|Вопросы:/i);
    for (const u of [q.url, ...(q.refs || [])])
      assert.equal(new URL(u).protocol, "https:");
  }
});
test("Retiring cases preserves bookmarks, cursor, valid answers and archived scores", () => {
  for (const done of [false, true]) {
    const db = {
      saved: ["З13", "З21"],
      memory: { З13: 2 },
      stats: { З13: {} },
      runs: {
        case: {
          ids: ["З1", "З13", "З21"],
          input: { З1: ["a"], З13: ["b"] },
          points: { З1: 1, З13: 0 },
          index: 2,
          undo: { id: "З13" },
        },
        exam: {
          ids: [...Array(30).fill("t"), "З12", "m"],
          index: 30,
          done,
          points: { t: 1, З12: 32 },
          input: { З12: ["old"], m: ["ok"] },
        },
      },
    };
    retireCases(db, "З1");
    retireCases(db, "З1");
    assert.deepEqual(db.saved, ["З21"]);
    assert.deepEqual(db.runs.case.points, { З1: 1 });
    assert.equal(db.runs.case.index, 1);
    assert(!db.runs.case.undo);
    assert.equal(db.runs.exam.ids[30], done ? "archived" : "З1");
    assert.equal(db.runs.exam.points.archived, done ? 32 : undefined);
    assert.deepEqual(db.runs.exam.input.m, ["ok"]);
    assert(!db.runs.exam.input.З12);
  }
});
