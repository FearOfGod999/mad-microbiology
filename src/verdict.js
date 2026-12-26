// Written sections must both be graded before the exam score is final.
export function verdictScore(run, byId) {
  const { key, points, ids, flash } = run;
  const exam = key === "exam";
  if (flash || !ids.length || !ids.every((id) => id in points)) return null;
  if (!exam && !ids.every((id) => byId[id].o || byId[id].recall)) return null;
  const total = exam ? 100 : ids.length;
  const earned = ids.reduce((n, id) => n + points[id], 0);
  return earned * 100 < total * 70
    ? Math.floor((earned * 1000) / total) / 10
    : null;
}
