const retired = new Set(Array.from({ length: 9 }, (_, i) => "З" + (i + 12)));

export function retireCases(db, replacement) {
  db.saved = db.saved.filter((id) => !retired.has(id));
  for (const id of retired) {
    delete db.stats[id];
    delete db.memory[id];
  }
  for (const [key, r] of Object.entries(db.runs)) {
    if (!r.ids.some((id) => retired.has(id))) continue;
    const cursor = r.ids[r.index];
    const before = r.ids
      .slice(0, r.index)
      .filter((id) => !retired.has(id)).length;
    if (key === "exam") {
      const id = r.ids[30];
      if (r.done) {
        r.ids[30] = "archived";
        if (id in r.points) r.points.archived = r.points[id];
        if (id in r.input) r.input.archived = r.input[id];
      } else {
        r.ids[30] = replacement;
        r.changedCase = true;
      }
    } else {
      r.ids = r.ids.filter((id) => !retired.has(id));
      if (!r.ids.length) {
        delete db.runs[key];
        continue;
      }
      r.index = retired.has(cursor)
        ? Math.min(before, r.ids.length - 1)
        : r.ids.indexOf(cursor);
    }
    for (const id of retired) {
      delete r.input[id];
      delete r.points[id];
      delete r.orders?.[id];
    }
    if (retired.has(r.reveal)) delete r.reveal;
    if (retired.has(r.undo?.id)) delete r.undo;
  }
}
