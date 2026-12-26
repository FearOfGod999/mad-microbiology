import test from "node:test";
import assert from "node:assert/strict";
import { verdictScore } from "./src/verdict.js";

function series(count, correct) {
  const ids = Array.from({ length: count }, (_, i) => "T" + i);
  const byId = Object.fromEntries(ids.map((id) => [id, { o: [] }]));
  const points = Object.fromEntries(
    ids.map((id, i) => [id, Number(i < correct)]),
  );
  return [{ key: "topics", ids, points }, byId];
}
test("Only completed test runs strictly below 70% get a verdict", () => {
  for (const [n, right, expected] of [
    [1, 0, 0],
    [3, 2, 66.6],
    [10, 7, null],
    [10, 8, null],
    [1112, 778, 69.9],
  ]) {
    assert.equal(verdictScore(...series(n, right)), expected);
  }
  const [run, bank] = series(5, 2);
  run.key = "marathon";
  bank.T0 = { recall: true };
  assert.equal(verdictScore(run, bank), 40);
  assert.equal(verdictScore({ ...run, flash: true }, bank), null);
  bank.T1 = { name: "Card" };
  assert.equal(verdictScore(run, bank), null);
});
test("Exam waits for both self-assessments and counts their actual points", () => {
  const [run, bank] = series(30, 20);
  run.key = "exam";
  run.ids.push("case", "drug");
  assert.equal(verdictScore(run, bank), null);
  run.points.case = 30;
  assert.equal(verdictScore(run, bank), null);
  run.points.drug = 20;
  assert.equal(verdictScore(run, bank), null);
  run.points.case = 29;
  assert.equal(verdictScore(run, bank), 69);
  run.points.drug = 0;
  assert.equal(verdictScore(run, bank), 49);
});
