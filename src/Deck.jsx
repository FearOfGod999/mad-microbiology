import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  Undo2,
  Shuffle,
  Maximize,
  Minimize,
  CircleHelp,
  Grid3X3,
  RotateCcw,
  Pointer,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
} from "lucide-react";
import "./deck.css";
const grades = ["Без оценки", "Вижу впервые", "Знаком, но не выучил", "Знаю"];
const short = ["Не изучал", "Впервые", "Знаком", "Знаю"];
const arrows = [Pointer, ArrowLeft, ArrowDown, ArrowRight];
const filters = [
  ["all", "Все карточки"],
  ["hard", "Дожим"],
  ["0", "Только неизученные"],
  ["fav", "Избранное"],
  ["1", grades[1]],
  ["2", grades[2]],
  ["3", grades[3]],
];
export function subset(pool, f, db) {
  return pool.filter(({ id }) => {
    const g = db.memory[id] || 0;
    return (
      f === "all" ||
      (f === "hard"
        ? g === 1 || g === 2
        : f === "fav"
          ? db.saved.includes(id)
          : +f === g)
    );
  });
}
export function DeckOptions({ pool, db, value, change }) {
  return (
    <label className="field">
      Подборка
      <select value={value} onChange={(e) => change(e.target.value)}>
        {filters.map(([v, label]) => (
          <option key={v} value={v}>
            {label} · {subset(pool, v, db).length}
          </option>
        ))}
      </select>
      <small>
        {value === "hard"
          ? "Красные и жёлтые карточки будут возвращаться, пока вы не отметите каждую «Знаю»."
          : value === "fav"
            ? "Добавляйте карточки в избранное значком закладки."
            : "Оценки сохраняются между занятиями."}
      </small>
    </label>
  );
}
function Guide({ finish }) {
  const [step, set] = useState(0);
  useEffect(() => {
    if (step < 3) {
      const t = setTimeout(() => set(step + 1), 2350);
      return () => clearTimeout(t);
    }
  }, [step]);
  const Arrow = arrows[step];
  return (
    <div className="guide stack">
      <h2>Как учить карточки</h2>
      <div className={"demo g" + step} key={step}>
        <div>
          <Arrow size={36} />
        </div>
      </div>
      <h3>
        {
          [
            "Коснитесь для переворота",
            "Влево · Вижу впервые",
            "Вниз · Знаком, но не выучил",
            "Вправо · Знаю",
          ][step]
        }
      </h3>
      <p>
        {
          [
            "Сначала вспомните ответ. Нажмите на карточку, чтобы себя проверить.",
            "Смахните карточку влево, если материал пока незнаком.",
            "Смахните вниз, если помните ответ частично.",
            "Смахните вправо, если уверены в ответе. Ошибочный свайп можно отменить.",
          ][step]
        }
      </p>
      <div className="row">
        {grades.map((_, i) => (
          <button
            key={i}
            className={i === step ? "yes" : ""}
            aria-label={"Шаг " + (i + 1)}
            onClick={() => set(i)}
          >
            ●
          </button>
        ))}
      </div>
      <div className="row">
        <button onClick={finish}>Пропустить</button>
        <button
          className="primary"
          onClick={() => (step === 3 ? finish() : set(step + 1))}
        >
          {step === 3 ? "Начать" : "Дальше"} <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
function tool(I, title, click, disabled = false) {
  return (
    <button
      className="deckIcon"
      title={title}
      aria-label={title}
      onClick={click}
      disabled={disabled}
    >
      <I size={20} />
    </button>
  );
}
export default function Deck({
  r,
  db,
  edit,
  byId,
  home,
  markButton,
  logScore,
  mix,
  Photo,
  zoom,
  Modal,
  blocked,
}) {
  const [back, flip] = useState(false),
    [focus, expand] = useState(false),
    [map, openMap] = useState(false),
    [help, teach] = useState(!db.taught),
    [motion, move] = useState({}),
    [visit, setVisit] = useState(0),
    [filter, setFilter] = useState("all");
  const drag = useRef(),
    timer = useRef(),
    root = useRef(),
    busy = useRef(false);
  const id = r.ids[r.index],
    q = byId[id],
    g = db.memory[id] || 0,
    finished = r.complete;
  const count = (n) => r.ids.filter((k) => (db.memory[k] || 0) === n).length;
  const todo = r.ids.filter((k) => [1, 2].includes(db.memory[k]));
  React.useLayoutEffect(() => {
    const box = root.current;
    const stage = box.querySelector(".stage");
    if (!stage) return;
    function fit() {
      stage.style.removeProperty("min-height");
      const extra = Math.max(
        0,
        ...Array.from(
          stage.querySelectorAll(".faceBody"),
          (el) => el.scrollHeight - el.clientHeight,
        ),
      );
      if (extra > 0)
        stage.style.minHeight = stage.offsetHeight + extra + 4 + "px";
    }
    const observer = new ResizeObserver(fit);
    observer.observe(box.querySelector(".deckLine"));
    fit();
    return () => observer.disconnect();
  }, [visit, id, finished, focus, db.large]);
  useEffect(() => {
    const grid = root.current.querySelector("aside .deckGrid");
    const cell = grid?.querySelector("[aria-current=true]");
    if (cell && grid.clientHeight) {
      const y =
        cell.getBoundingClientRect().top - grid.getBoundingClientRect().top;
      if (y < 0 || y + 44 > grid.clientHeight)
        grid.scrollTop += y - grid.clientHeight / 2;
    }
  }, [id, filter, finished]);
  const hideGuide = () => {
    teach(false);
    edit((t, d) => {
      d.taught = true;
    });
  };
  function reset() {
    flip(false);
    move({});
    drag.current = null;
    setVisit((x) => x + 1);
    openMap(false);
    if (window.scrollY > root.current.offsetTop) root.current.scrollIntoView();
  }
  function jump(i) {
    if (busy.current) return;
    edit((t) => {
      t.index = i;
      t.complete = false;
    });
    reset();
  }
  function undo() {
    if (!r.undo || busy.current) return;
    edit((t, d) => {
      const u = t.undo;
      t.index = t.ids.indexOf(u.id);
      t.complete = false;
      if (u.memory) d.memory[u.id] = u.memory;
      else delete d.memory[u.id];
      if (u.points === undefined) delete t.points[u.id];
      else t.points[u.id] = u.points;
      if (d.stats[u.id]?.n === u.n) {
        if (u.stats) d.stats[u.id] = u.stats;
        else delete d.stats[u.id];
      }
      delete t.undo;
    });
    reset();
  }
  function rate(n) {
    if (busy.current || finished || blocked || help || map) return;
    busy.current = true;
    move({ out: n, grade: n });
    timer.current = setTimeout(
      () => {
        edit((t, d) => {
          t.undo = {
            id,
            memory: d.memory[id],
            stats: d.stats[id],
            points: t.points[id],
            n: (d.stats[id]?.n || 0) + 1,
          };
          d.memory[id] = n;
          t.points[id] = +(n === 3);
          logScore(d, id, n === 3);
          const length = t.ids.length;
          for (let j = 1; j <= length; j++) {
            const i = (t.index + j) % length,
              k = t.ids[i];
            if (t.drill ? d.memory[k] !== 3 : !(k in t.points)) {
              t.index = i;
              return;
            }
          }
          t.complete = true;
        });
        busy.current = false;
        reset();
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 5 : 295,
    );
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    function key(e) {
      if (
        blocked ||
        map ||
        help ||
        busy.current ||
        document.querySelector("dialog[open]") ||
        e.target.matches("input,select,textarea") ||
        e.repeat
      )
        return;
      if (e.key === "Escape") {
        leave();
        return;
      }
      if (e.key.toLowerCase() === "z") {
        undo();
        return;
      }
      if (finished) return;
      if (e.code === "Space" && !e.target.closest("button")) {
        e.preventDefault();
        flip(!back);
      }
      const n = ["", "ArrowLeft", "ArrowDown", "ArrowRight"].indexOf(e.key);
      if (n > 0) {
        e.preventDefault();
        rate(n);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function leave() {
    expand(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  function toggle() {
    if (focus) return leave();
    expand(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  useEffect(() => {
    const exit = () => {
      if (!document.fullscreenElement) expand(false);
    };
    document.addEventListener("fullscreenchange", exit);
    return () => {
      document.removeEventListener("fullscreenchange", exit);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
  function start(e) {
    if (
      busy.current ||
      e.button !== 0 ||
      !e.isPrimary ||
      e.target.closest("button,a")
    )
      return;
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function offset(e) {
    const x = e.clientX - drag.current.x,
      y = e.clientY - drag.current.y;
    return {
      x,
      y,
      grade:
        Math.max(Math.abs(x), Math.abs(y)) < 14
          ? 0
          : y > Math.abs(x)
            ? 2
            : Math.abs(x) >= Math.abs(y)
              ? x < 0
                ? 1
                : 3
              : 0,
    };
  }
  function end(e) {
    if (!drag.current || busy.current) return;
    const { x, y, grade } = offset(e);
    drag.current = null;
    if (grade && Math.max(Math.abs(x), y) > Math.min(78, innerWidth * 0.16))
      rate(grade);
    else {
      if (Math.hypot(x, y) < 10) flip(!back);
      move({});
    }
  }
  function again(drill) {
    edit((t) => {
      if (drill) t.ids = todo;
      t.index = 0;
      t.points = {};
      t.complete = false;
      t.drill = drill;
      delete t.undo;
    });
    reset();
  }
  const panel = (
    <div className="stack deckPanel">
      <h3>Все карточки</h3>
      <select
        aria-label="Фильтр карточек"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        {filters
          .filter(([v]) => v !== "hard")
          .map(([v, l]) => (
            <option key={v} value={v}>
              {l} ·{" "}
              {
                subset(
                  r.ids.map((k) => byId[k]),
                  v,
                  db,
                ).length
              }
            </option>
          ))}
      </select>
      <div className="deckGrid">
        {r.ids.map((k, i) =>
          subset([byId[k]], filter, db).length ? (
            <button
              key={k}
              className={"g" + (db.memory[k] || 0)}
              aria-current={k === id && !finished ? "true" : undefined}
              aria-label={
                "Карточка " + (i + 1) + " · " + grades[db.memory[k] || 0]
              }
              onClick={() => jump(i)}
            >
              {String(i + 1).padStart(2, "0")}
            </button>
          ) : null,
        )}
      </div>
    </div>
  );
  const done = r.drill ? count(3) : Object.keys(r.points).length;
  return (
    <section className={"deck " + (focus ? "zen" : "")} ref={root}>
      <div className="row deckTools">
        {tool(ArrowLeft, "Сохранить и выйти", home)}
        <b>{r.label.replace(" · Карточки", "")}</b>
        {tool(
          Shuffle,
          "Перемешать карточки",
          () => {
            if (!busy.current) {
              edit((t) => {
                t.ids = mix(t.ids);
                t.index = t.ids.indexOf(id);
              });
              reset();
            }
          },
          finished,
        )}
        {tool(Undo2, "Отменить последнюю оценку", undo, !r.undo)}
        {tool(CircleHelp, "Как учить карточки", () => teach(true))}
        {tool(
          focus ? Minimize : Maximize,
          focus ? "Выйти из полного экрана" : "Без отвлечений",
          toggle,
        )}
        <div className="deckMobile">
          {tool(Grid3X3, "Все карточки", () => openMap(true))}
        </div>
      </div>
      <div className="deckLayout">
        <div className="study stack">
          <div className="row">
            <small>
              {r.drill ? "Дожим · знаю" : "Оценено"} {done} из {r.ids.length}
            </small>
            <div className="counts">
              {[1, 2, 3, 0].map((n) => (
                <span className={"g" + n} title={grades[n]} key={n}>
                  {count(n)}
                </span>
              ))}
            </div>
          </div>
          <div className="deckLine">
            <i style={{ width: (100 * done) / r.ids.length + "%" }} />
          </div>
          {finished ? (
            <div className="deckEnd stack card">
              <Check size={42} />
              <h2>
                {count(3) === r.ids.length ? "Всё выучено!" : "Серия завершена"}
              </h2>
              <p>
                Знаю · {count(3)}　 К повторению · {todo.length}
              </p>
              {!!todo.length && (
                <button className="primary" onClick={() => again(true)}>
                  Дожим · {todo.length}
                </button>
              )}
              <button className="secondary" onClick={() => again(false)}>
                Ещё круг
              </button>
              <button onClick={home}>На главную</button>
            </div>
          ) : (
            <>
              <div className="stage" key={visit}>
                <div
                  className={
                    "sheet g" + (motion.grade || 0) + (motion.out ? " fly" : "")
                  }
                  style={{
                    "--dx": (motion.x || 0) + "px",
                    "--dy": (motion.y || 0) + "px",
                    "--rot": (motion.x || 0) / 18 + "deg",
                  }}
                  onPointerDown={start}
                  onPointerMove={(e) => {
                    if (drag.current && !busy.current) move(offset(e));
                  }}
                  onPointerUp={end}
                  onPointerCancel={() => {
                    drag.current = null;
                    if (!busy.current) move({});
                  }}
                >
                  <div className={"turner " + (back ? "showBack" : "")}>
                    {[false, true].map((side) => (
                      <div
                        key={String(side)}
                        className={"face " + (side ? "reverse" : "front")}
                        inert={side !== back}
                      >
                        <div className="row">
                          <small className={"g" + g}>
                            {q.visual ? "Фото" : q.name ? "Препарат" : "Задача"}{" "}
                            {r.index + 1} / {r.ids.length} · {grades[g]}
                          </small>
                          {markButton(id)}
                        </div>
                        <div className="faceBody">
                          {side ? (
                            <>
                              {q.group && <small>{q.loc}</small>}
                              {q.a.map((v, i) => (
                                <div key={i}>
                                  <small>
                                    {q.name
                                      ? ["Название", "Состав", "Применение"][i]
                                      : "Образец ответа"}
                                  </small>
                                  <p>{v}</p>
                                </div>
                              ))}
                            </>
                          ) : q.visual ? (
                            <Photo deck q={q} zoom={zoom} />
                          ) : q.name ? (
                            <h2>{q.name}</h2>
                          ) : (
                            <>
                              {q.partial && <small>Фрагмент задачи</small>}
                              <p>{q.s}</p>
                            </>
                          )}
                        </div>
                        <button
                          className="flipHint"
                          onClick={() => flip(!back)}
                        >
                          <RotateCcw size={16} />
                          {side
                            ? "Вернуться к вопросу"
                            : "Нажмите, чтобы перевернуть"}
                        </button>
                      </div>
                    ))}
                  </div>
                  {!!motion.grade && (
                    <b className="stamp">{grades[motion.grade]}</b>
                  )}
                </div>
              </div>
              <div className="ratings">
                {[1, 2, 3].map((n) => {
                  const Arrow = arrows[n];
                  return (
                    <button
                      key={n}
                      className={"g" + n}
                      aria-label={grades[n]}
                      title={grades[n]}
                      onClick={() => rate(n)}
                    >
                      <Arrow size={23} />
                      {short[n]}
                    </button>
                  );
                })}
              </div>
              <div className="row deckNav">
                {tool(
                  ChevronLeft,
                  "Предыдущая карточка",
                  () => jump(r.index - 1),
                  !r.index,
                )}
                <button onClick={() => openMap(true)}>
                  <Layers size={17} /> {r.index + 1} / {r.ids.length}
                </button>
                {tool(
                  ChevronRight,
                  "Следующая карточка",
                  () => jump(r.index + 1),
                  r.index === r.ids.length - 1,
                )}
              </div>
            </>
          )}
        </div>
        <aside className="card">{panel}</aside>
      </div>
      {map && <Modal close={() => openMap(false)}>{panel}</Modal>}
      {help && (
        <Modal close={hideGuide}>
          <Guide finish={hideGuide} />
        </Modal>
      )}
    </section>
  );
}
