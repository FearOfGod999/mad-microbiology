import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Bookmark,
  Settings,
  ArrowUpRight,
  Clock3,
  BookOpen,
  Images,
  Shuffle,
  Layers,
  PenLine,
  ListChecks,
  Zap,
  Stethoscope,
  Microscope,
  Send,
  X,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Check,
  RotateCcw,
  Grid3X3,
  Search,
  Maximize2,
  CheckCircle2,
  XCircle,
  Play,
  ChartPie,
  Focus,
} from "lucide-react";
import "@fontsource-variable/manrope";
import office from "./media/office.webp";
import verdict from "./media/verdict.webp";
import { retireCases } from "./retire.js";
import { verdictScore } from "./verdict.js";
import portrait from "./media/welcome.png";
import bank from "./bank.json";
import "./style.css";
import Deck, { DeckOptions, subset } from "./Deck.jsx";
import Figure from "./Figure.jsx";
import "./layout.css";

const files = import.meta.glob("./photos/*", {
  eager: true,
  import: "default",
});
const photos = Object.fromEntries(
  Object.entries(files).map(([k, v]) => [Number(k.match(/image(\d+)/)[1]), v]),
);

const topics = [
  "Вирусология",
  "Микология и протозоология",
  "Антимикробные препараты",
  "Иммунология",
  "Генетика и бактериофаги",
  "Микробиота и санитария",
  "Частная бактериология",
  "Инфекция и эпидемиология",
  "Общая микробиология",
  "Методы диагностики и лабораторная микробиология",
];
const names = {
  exam: "Пробный экзамен",
  photo: "Препараты по фото",
  topics: "Тесты по темам",
  marathon: "Марафон",
  case: "Ситуационные задачи",
  drug: "Макропрепараты",
  errors: "Работа над ошибками",
  saved: "Закладки",
  progress: "Прогресс",
  settings: "Настройки",
  method: "Методика экзамена",
  all: "Все задания",
};
const byId = Object.fromEntries(bank.map((x) => [x.id, x])),
  tests = bank.filter((x) => x.o || x.recall),
  cases = bank.filter((x) => x.id.startsWith("З")),
  drugs = bank.filter((x) => x.name),
  photoDrugs = drugs
    .filter((x) => x.img)
    .map((q) => ({ ...q, id: "Ф" + q.id.slice(1), visual: true })),
  examDrugs = drugs.filter((x) => !x.extra);
for (const q of photoDrugs) byId[q.id] = q;
const modes = [
  [
    "topics",
    ListChecks,
    topics.length +
      " тем · " +
      tests.length.toLocaleString("ru-RU") +
      " заданий",
  ],
  ["marathon", Zap, "Все задания подряд"],
  ["case", Stethoscope, cases.length + " задач и карточки"],
  ["drug", Microscope, "Состав и применение"],
  ["photo", Images, "Распознавание по фото"],
  ["errors", Focus, "Повторить сложные вопросы"],
];
// This placeholder is only reachable in submitted legacy tickets.
byId.archived = { id: "archived", s: "Задача снята с публикации", a: [] };
const key = "madMicro.1";
function empty() {
  return {
    memory: {},
    shuffle: true,
    large: false,
    runs: {},
    saved: [],
    stats: {},
    history: [],
  };
}
function read() {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    const x = { ...empty(), ...stored, seen: stored?.seen ?? Boolean(stored) };
    retireCases(x, cases[0].id);
    for (const [k, r] of Object.entries(x.runs)) {
      if (!r.ids.every((id) => byId[id])) {
        delete x.runs[k];
        continue;
      }
      if (r.flash && !k.startsWith("cards-")) {
        for (const [id, p] of Object.entries(r.points))
          x.memory[id] ??= p ? 3 : 2;
        r.key = "cards-" + k;
        x.runs[r.key] = r;
        delete x.runs[k];
      }
      if (!r.edition) {
        r.earlier = r.ids.filter((id) => byId[id].rev && id in r.input);
        r.edition = 2;
      }
      if (r.edition < 3 && r.ids.includes("Т0377") && r.input["Т0377"])
        r.earlier = [...new Set([...(r.earlier || []), "Т0377"])];
      if (!r.caseRevision) {
        const updated = r.ids.filter((id) => byId[id].restored && id in r.input);
        if (updated.length)
          r.earlier = [...new Set([...(r.earlier || []), ...updated])];
        r.caseRevision = 7;
      }
      // Extend the current marathon without moving its cursor or changing old answers.
      if (k === "marathon" && !r.done) {
        const existing = new Set(r.ids);
        for (const q of mix(tests.filter((q) => !existing.has(q.id)))) {
          r.ids.push(q.id);
          if (!q.o) continue;
          const order = q.o.map((_, i) => i);
          r.orders[q.id] = x.shuffle ? mix(order) : order;
        }
      }
    }
    return x;
  } catch {
    return empty();
  }
}
const mix = (arr) => {
  let a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const book = (id) =>
  byId[id].o || byId[id].recall
    ? topics[byId[id].t]
    : byId[id].visual
      ? "Препарат по фото"
      : byId[id].name
        ? "Макропрепарат"
        : "Задача";
const letters = "АБВГДЕЖЗ";
const fields = ["Название", "Состав", "Применение"];
const weight = (id) =>
  byId[id].o || byId[id].recall ? 1 : byId[id].name ? 20 : 50;
const answered = (r, id) =>
  !!r.input[id]?.some((v) => typeof v === "number" || v?.trim());
const correct = (q, a = []) =>
  q.a.length === a.length && q.a.every((v) => a.includes(v));
const sum = (r) => Object.values(r.points).reduce((a, b) => a + b, 0);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
function logScore(d, id, ok) {
  let s = d.stats[id] || { n: 0, right: 0 };
  d.stats[id] = { n: s.n + 1, right: s.right + Number(ok), ok };
}
function record(d, r) {
  const exam = r.key === "exam";
  const line = {
    key: r.key,
    label: r.label,
    date: r.date,
    n: r.ids.length,
    score: sum(r),
    max: exam ? 100 : r.ids.length,
    partial: exam && Object.keys(r.points).length < 32,
  };
  d.history = [line, ...d.history.filter((v) => v.date !== r.date)].slice(
    0,
    40,
  );
}
function submit(d, r) {
  r.done = true;
  if (r.key === "exam") {
    for (let id of r.ids) {
      if (!byId[id].o) continue;
      // Legacy tickets offered a single choice before the second valid option was identified.
      const ok =
        r.edition < 3 && id === "Т0377"
          ? r.input[id]?.length === 1 && byId[id].a.includes(r.input[id][0])
          : correct(byId[id], r.input[id]);
      r.points[id] = +ok;
      logScore(d, id, ok);
    }
    r.index = 30;
  }
  record(d, r);
}
function Brand() {
  return (
    <svg
      viewBox="0 0 69 36"
      width="60"
      height="32"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M1 1h26v7H9v5h9a11 11 0 0 1 0 22H1zm8 19v8h8a4 4 0 0 0 0-8z"
      />
      <path d="M29 35V1h8l11 15L59 1h9v34h-8V13L48 29 37 14v21z" />
    </svg>
  );
}
function TG() {
  return (
    <a
      className="tg"
      href="https://t.me/brainfucker01"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Send size={20} /> @brainfucker01
    </a>
  );
}
function Icon({ icon: Icon, label, active, ...p }) {
  return (
    <button
      type="button"
      className={"icon " + (active ? "active" : "")}
      aria-label={label}
      title={label}
      {...p}
    >
      <Icon size={21} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
function Line({ a, b }) {
  return (
    <div className="line">
      <i style={{ width: pct(a, b) + "%" }} />
    </div>
  );
}
function Modal({ children, close, wide = false, locked = false, labelledBy }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) close();
      }}
      onClick={(e) => {
        if (!locked && e.target === ref.current) close();
      }}
    >
      <div className="modal">
        {!locked && (
          <div className="close">
            <Icon label="Закрыть" icon={X} onClick={close} />
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
function Method() {
  return (
    <div className="stack">
      <span className="eyebrow">КГМУ · Лечебное дело · III курс · 2026/27</span>
      <h2>Методика экзамена</h2>
      <p>
        Письменный билет. На все три части даётся 55 минут. Можно возвращаться к
        вопросам до сдачи.
      </p>
      {[
        "30 тестов с одним ответом",
        "Ситуационная задача",
        "Описание макропрепарата",
      ].map((v, i) => (
        <div className="row rule" key={v}>
          <b>{v}</b>
          <strong>{[30, 50, 20][i]}%</strong>
        </div>
      ))}
      <p>
        Каждый верный тест даёт 1 балл. В задаче ответьте на все вопросы. Для
        препарата дано название. Укажите состав и применение без подсказки по
        фото.
      </p>
      <p>
        После сдачи или по истечении времени тесты проверяются автоматически.
        Сверьте письменные ответы с образцами и укажите частичный балл
        самостоятельно.
      </p>
      <details>
        <summary>Памятка для аудитории</summary>
        <p>
          Возьмите зачётную книжку и халат. На первом листе укажите дату,
          группу, ФИО, вариант, номер задачи и время получения. На бланке
          препарата укажите дату, группу и ФИО. В конце запишите время сдачи и
          поставьте подпись.
        </p>
      </details>
      <small>
        Это тренировочная оценка за билет. Итог по дисциплине учитывает и работу
        в семестре. Здесь используются учебные адаптации, без практических
        лабораторных протоколов.
      </small>
    </div>
  );
}
function Photo({ q, zoom, deck = false }) {
  if (deck)
    return (
      <div className="deckPic">
        <img
          draggable={false}
          src={photos[q.img]}
          className={q.img === 14 ? "turn" : ""}
          alt="Упаковка препарата"
        />
        <button aria-label="Увеличить фото" onClick={() => zoom(q.img)}>
          <Maximize2 size={20} />
        </button>
      </div>
    );
  return q.img ? (
    <button
      className="photo"
      aria-label="Увеличить фото"
      onClick={() => zoom(q.img)}
    >
      <img
        className={q.img === 14 ? "turn" : ""}
        src={photos[q.img]}
        alt="Упаковка препарата"
      />
      <Maximize2 size={18} />
    </button>
  ) : null;
}
function Key({ q, ans, review = false }) {
  return (
    <div className="stack solution">
      {q.recall ? (
        <>
          {review && (
            <div>
              <small>Ваш ответ</small>
              <p>{ans?.[0]?.trim() || "Самопроверка без записи"}</p>
            </div>
          )}
          <div>
            <small>Ответ из сборника</small>
            <b>{q.a[0]}</b>
          </div>
          <p>{q.e}</p>
        </>
      ) : q.o ? (
        <>
          {review && (
            <div>
              <small>Ваш ответ</small>
              <p>{ans?.map((i) => q.o[i]).join(" · ") || "Пропущено"}</p>
            </div>
          )}
          <div>
            <small>Правильный ответ</small>
            <b>{q.a.map((i) => q.o[i]).join(" · ")}</b>
            {q.fig && <Figure q={q} j={q.a[0]} />}
          </div>
          {q.e && <p>{q.e}</p>}
        </>
      ) : (
        q.a.map((v, i) => (
          <div key={i}>
            <small>{q.name ? fields[i] : "Образец ответа"}</small>
            <p>{v}</p>
          </div>
        ))
      )}
      <small>
        {q.o && !q.url && !q.exam && "Ключ сборника · "}
        {q.extra && "Вне билета · "}
        {q.id} · {q.loc}{" "}
        {q.url && (
          <a href={q.url} target="_blank" rel="noreferrer">
            {q.group ? "Сверка ↗" : q.edition ? "По теме ↗" : "Источник ↗"}
          </a>
        )}
        {q.refs?.map((link, i) => (
          <React.Fragment key={link}>
            {" "}
            ·{" "}
            <a href={link} target="_blank" rel="noreferrer">
              Источник {i + 2} ↗
            </a>
          </React.Fragment>
        ))}
      </small>
    </div>
  );
}
function Series({ title, mode, pool: all, onStart, children, db }) {
  const [flash, setFlash] = useState(false),
    [amount, setAmount] = useState("all"),
    [custom, setCustom] = useState(""),
    [random, setRandom] = useState(false),
    [start, setStart] = useState(1);
  const [pick, setPick] = useState("all");
  const pool = flash ? subset(all, pick, db) : all;
  const max = pool.length,
    count =
      amount === "all" ? max : amount === "custom" ? Number(custom) : amount;
  const valid = Number.isInteger(count) && count >= 1 && count <= max;
  const text =
    mode === "case"
      ? "Ответьте на вопросы задачи и сверьтесь с образцом."
      : mode === "photo"
        ? "Узнайте препарат по упаковке. Фото в экзамене не используются."
        : mode === "drug"
          ? "По названию вспомните состав и применение. Все задания без фото."
          : "";
  function begin() {
    if (!valid) return;
    const list = random ? mix(pool) : pool.slice(start - 1);
    onStart(list.slice(0, count), flash, flash && pick === "hard");
  }
  return (
    <div className="stack series">
      <h2>{title}</h2>
      {children}
      {text && (
        <>
          <p>
            {flash
              ? "Вспомните ответ, переверните карточку и отметьте, что нужно повторить."
              : text}
          </p>
          <div className="chips format">
            <button
              className={!flash ? "selected" : ""}
              aria-pressed={!flash}
              onClick={() => {
                setFlash(false);
                setStart(1);
                setAmount("all");
              }}
            >
              <PenLine size={17} /> Решать
            </button>
            <button
              className={flash ? "selected" : ""}
              aria-pressed={flash}
              onClick={() => {
                setFlash(true);
                setStart(1);
                setAmount("all");
              }}
            >
              <Layers size={17} /> Карточки
            </button>
          </div>
        </>
      )}
      {flash && (
        <DeckOptions
          pool={all}
          db={db}
          value={pick}
          change={(v) => {
            setPick(v);
            setStart(1);
            setAmount("all");
          }}
        />
      )}
      {!max ? (
        <p role="status">В этой подборке пока нет карточек. Выберите другую.</p>
      ) : (
        <>
          <div>
            <small>Количество заданий</small>
            <div className="chips quantity">
              {["all", 5, 10, 15, "custom"].map((v) => (
                <button
                  key={v}
                  disabled={v > max}
                  aria-pressed={v === amount}
                  className={v === amount ? "selected" : ""}
                  onClick={() => {
                    setAmount(v);
                    setStart(1);
                  }}
                >
                  {v === "all" ? "Все · " + max : v === "custom" ? "Своё" : v}
                </button>
              ))}
            </div>
          </div>
          {amount === "custom" && (
            <label className="field">
              От 1 до {max}
              <input
                autoFocus
                type="number"
                min="1"
                max={max}
                value={custom}
                placeholder="Количество заданий"
                onChange={(e) => {
                  setCustom(e.target.value);
                  setStart(1);
                }}
              />
            </label>
          )}
          <button
            className={"row rule order " + (random ? "yes" : "")}
            aria-pressed={random}
            onClick={() => setRandom(!random)}
          >
            <Shuffle size={18} /> Перемешать{" "}
            <span>{random ? "Вкл" : "Выкл"}</span>
          </button>
          {valid && !random && count < max && (
            <label className="field">
              Начать с задания
              <select value={start} onChange={(e) => setStart(+e.target.value)}>
                {pool.slice(0, max - count + 1).map((q, i) => (
                  <option key={q.id} value={i + 1}>
                    № {i + 1} · {q.id}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="primary" disabled={!valid} onClick={begin}>
            {flash
              ? "Открыть карточки"
              : count === max
                ? "Решить все"
                : "Начать"}
            {valid ? " · " + count : ""} <ArrowRight size={18} />
          </button>
        </>
      )}
    </div>
  );
}
function App() {
  const [db, set] = useState(read),
    [page, setPage] = useState("home"),
    [modal, show] = useState(db.seen ? "splash" : "first"),
    [failed, fail] = useState(false);
  const [filter, filterBy] = useState(""),
    [topic, choose] = useState(null),
    [zoomId, zoom] = useState(null);
  const [now, tick] = useState(Date.now),
    [pending, plan] = useState(null);
  useEffect(() => {
    const timer = setTimeout(
      () => show((v) => (v === "splash" ? "" : v)),
      2100,
    );
    return () => clearTimeout(timer);
  }, []);
  const exam = db.runs.exam;
  const stats = Object.values(db.stats),
    errors = Object.keys(db.stats).filter((id) => !db.stats[id].ok && byId[id]);
  const counts = { saved: db.saved, errors };
  const seconds = exam
    ? Math.max(0, Math.ceil((exam.date + 3300000 - now) / 1000))
    : 0;
  const clock =
    Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  const mutate = (fn) =>
    set((prev) => {
      const d = structuredClone(prev);
      fn(d);
      return d;
    });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(db));
    } catch {
      fail(true);
    }
  }, [db]);
  useEffect(() => {
    if (!exam || exam.done) return;
    const interval = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(interval);
  }, [exam?.date, exam?.done]);
  useEffect(() => {
    if (exam && !exam.done && seconds === 0) {
      mutate((d) => {
        const r = d.runs.exam;
        if (!r.done) {
          r.timeout = true;
          submit(d, r);
        }
      });
      show("");
      zoom(null);
      setPage("exam");
      window.scrollTo(0, 0);
    }
  }, [seconds, exam?.done]);
  function close() {
    show("");
  }
  function go(p) {
    close();
    setPage(p);
    filterBy("");
    choose(null);
    window.scrollTo(0, 0);
  }
  function target(k) {
    return "run." + k;
  }
  const active = page.startsWith("run.")
    ? db.runs[page.slice(4)]
    : page === "exam"
      ? exam
      : null;
  function resume(k) {
    tick(Date.now());
    go(k === "exam" ? "exam" : target(k));
  }
  function launch(
    k,
    arr,
    label = names[k],
    force = false,
    flash = false,
    drill = false,
  ) {
    if (!arr.length) return;
    const old = db.runs[k];
    if (old && !old.done && !old.complete && !force) {
      plan({ k, arr, label, flash, drill });
      show("replace");
      return;
    }
    const date = Date.now(),
      ids = arr.map((q) => q.id),
      orders = {};
    for (const q of arr)
      if (q.o) {
        const order = q.o.map((_, i) => i);
        orders[q.id] = db.shuffle ? mix(order) : order;
      }
    const run = {
      edition: 5,
      caseRevision: 7,
      drill,
      flash,
      key: k,
      label,
      date,
      ids,
      orders,
      index: 0,
      input: {},
      points: {},
      done: false,
    };
    mutate((d) => (d.runs[k] = run));
    tick(date);
    resume(k);
  }
  function open(k) {
    if (k === "topics" || k === "progress" || k === "saved" || k === "errors") {
      go(k);
      return;
    }
    if (["case", "drug", "photo"].includes(k)) {
      show(k);
      return;
    }
    if (db.runs[k] && !db.runs[k].done) {
      resume(k);
      return;
    }
    if (k === "marathon") {
      launch(k, mix(tests));
      return;
    }
    show(k);
  }
  function startExam() {
    launch("exam", [
      ...mix(tests.filter((x) => x.exam)).slice(0, 30),
      mix(cases.filter((q) => !q.partial))[0],
      mix(examDrugs)[0],
    ]);
  }
  function bookmark(id) {
    mutate((d) => {
      d.saved = d.saved.includes(id)
        ? d.saved.filter((v) => v !== id)
        : [id, ...d.saved];
    });
  }
  function markButton(id) {
    return (
      <Icon
        label={db.saved.includes(id) ? "Убрать из закладок" : "В закладки"}
        icon={Bookmark}
        active={db.saved.includes(id)}
        onClick={() => bookmark(id)}
      />
    );
  }
  function edit(fn) {
    mutate((d) => fn(d.runs[active.key], d));
  }
  function jump(i) {
    edit((r) => (r.index = i));
    show("");
    window.scrollTo(0, 0);
  }
  function finish() {
    const score = verdictScore(active, byId);
    edit((r, d) => submit(d, r));
    show(score === null ? "" : "verdict");
    window.scrollTo(0, 0);
  }
  function continuation(k) {
    const r = db.runs[k];
    return r && !r.done ? (
      <button className="row card resume" onClick={() => resume(k)}>
        <Play size={18} /> {r.complete ? "Итоги" : "Продолжить"} · {r.label}{" "}
        <span>
          {r.index + 1} / {r.ids.length}
        </span>
        <ChevronRight />
      </button>
    ) : null;
  }
  function intro(k, description) {
    return (
      <>
        <button className="text" onClick={() => go("home")}>
          <ArrowLeft size={17} /> Главная
        </button>
        <h1>{names[k]}</h1>
        {description && <p>{description}</p>}
      </>
    );
  }
  function home() {
    const finished = tests.filter((q) => db.stats[q.id]?.n).length;
    return (
      <>
        <section className="hero" aria-labelledby="exam-heading">
          <div className="cover" aria-hidden="true">
            <img src={office} fetchPriority="high" alt="" />
          </div>
          <h1 id="exam-heading">
            Пробный <b>экзамен</b>
          </h1>
          <div className="spec">
            <b>
              <Clock3 size={18} />
              {exam && !exam.done ? clock : "55 минут"}
            </b>
            <span>30 тестов · 1 задача · 1 препарат</span>
          </div>
          <div className="actions">
            <button className="primary big" onClick={() => open("exam")}>
              {exam && !exam.done ? "Продолжить" : "Начать экзамен"}{" "}
              <ArrowUpRight size={20} />
            </button>
            <button className="text white" onClick={() => show("method")}>
              <BookOpen strokeWidth={1.6} size={19} /> Методика
            </button>
          </div>
        </section>
        {exam?.done && (
          <button className="resume row card" onClick={() => resume("exam")}>
            <ChartPie size={20} />
            {exam.ids.every((id) => id in exam.points)
              ? "Разбор последнего экзамена"
              : "Оценить письменные ответы"}
            <ChevronRight />
          </button>
        )}
        <div className="modeTitle">
          <h2>Режимы подготовки</h2>
          <button className="studyProgress" onClick={() => go("progress")}>
            <span>
              Пройдено{" "}
              <b>
                {finished} из {tests.length.toLocaleString("ru-RU")}
              </b>
            </span>
            <Line a={finished} b={tests.length} />
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid">
          {modes.map(([k, I, desc]) => {
            const r = db.runs[k] || db.runs["cards-" + k];
            return (
              <button key={k} className="mode" onClick={() => open(k)}>
                <span className="tile">
                  <I size={30} strokeWidth={1.5} />
                </span>
                <span className="caption">
                  <b>{names[k]}</b>
                  <span>
                    {r && !r.done && !r.complete
                      ? "Продолжить · " + (r.index + 1) + " из " + r.ids.length
                      : k === "errors" && errors.length
                        ? "К повторению · " + errors.length
                        : desc}
                  </span>
                </span>
                <ArrowUpRight className="corner" size={18} strokeWidth={1.6} />
              </button>
            );
          })}
        </div>
      </>
    );
  }
  function topicPage() {
    return (
      <section className="inner stack">
        {intro(
          "topics",
          "Выберите тему. По умолчанию откроются все её вопросы по порядку.",
        )}
        {continuation("topics")}
        <div className="pairs">
          {topics.map((title, i) => {
            const g = tests.filter((q) => q.t === i),
              ok = g.filter((x) => db.stats[x.id]?.ok).length;
            return (
              <button
                key={i}
                className="stack card listItem"
                onClick={() => {
                  choose(i);
                  show("topics");
                }}
              >
                <div className="row">
                  <b>{title}</b>
                  <ChevronRight />
                </div>
                <small>
                  Решено верно · {ok} из {g.length}
                </small>
                <Line a={ok} b={g.length} />
              </button>
            );
          })}
        </div>
      </section>
    );
  }
  function collection(k) {
    const ids = counts[k],
      visible = ids.filter((id) =>
        ((byId[id].name || byId[id].s) + book(id) + id)
          .toLowerCase()
          .includes(filter.toLowerCase()),
      );
    return (
      <section className="inner stack">
        {intro(
          k,
          k === "saved"
            ? "Вопросы и карточки, которые вы отметили."
            : "После верного ответа задание исчезнет из этого списка.",
        )}
        {continuation(k)}
        {!!ids.length && (
          <>
            <label className="search">
              <Search size={20} />
              <input
                placeholder="Поиск по вопросам и темам"
                value={filter}
                onChange={(e) => filterBy(e.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={!visible.length}
              onClick={() => launch(k, mix(visible.map((id) => byId[id])))}
            >
              Пройти подборку · {visible.length}
              <Play size={17} />
            </button>
            {visible.map((id) => (
              <div key={id} className="row card listItem">
                <button
                  className="stack plain"
                  onClick={() => launch(k, [byId[id]])}
                >
                  <small>{book(id)}</small>
                  {byId[id].name || byId[id].s}
                </button>
                {markButton(id)}
              </div>
            ))}
            {!visible.length && <p>По вашему запросу ничего не найдено.</p>}
          </>
        )}
        {!ids.length && (
          <div className="stack card empty">
            <CheckCircle2 />
            <b>
              {k === "saved"
                ? "Закладок пока нет"
                : "Сейчас нет заданий с ошибками"}
            </b>
            <p>
              {k === "saved"
                ? "Нажмите значок закладки рядом с вопросом, чтобы сохранить его здесь."
                : "Здесь появятся тесты с ошибками и карточки, которые вы захотите повторить."}
            </p>
            <button className="primary" onClick={() => open("topics")}>
              К тестам по темам
            </button>
          </div>
        )}
      </section>
    );
  }
  function progress() {
    const n = stats.reduce((v, s) => v + s.n, 0),
      right = stats.reduce((v, s) => v + s.right, 0);
    return (
      <section className="inner stack">
        {intro(
          "progress",
          "Данные хранятся в этом браузере. В статистику входят проверенные тесты и самооценка карточек.",
        )}
        <div className="totals">
          {[
            [
              stats.length + " / " + (bank.length + photoDrugs.length),
              "Пройдено",
            ],
            [n ? pct(right, n) + "%" : "—", "Точность"],
            [errors.length, "К повторению"],
          ].map(([v, l]) => (
            <div className="card" key={l}>
              <h2>{v}</h2>
              <small>{l}</small>
            </div>
          ))}
        </div>
        {Object.keys(db.runs).map((k) => (
          <React.Fragment key={k}>{continuation(k)}</React.Fragment>
        ))}
        {exam?.done && (
          <button className="secondary" onClick={() => resume("exam")}>
            Последний экзамен · разбор <ArrowRight size={17} />
          </button>
        )}
        <h2>Темы</h2>
        <div className="card stack listItem">
          {[...topics, names.case, names.drug, names.photo].map((t, i) => {
            const qs =
              i === topics.length
                ? cases
                : i === topics.length + 1
                  ? drugs
                  : i === topics.length + 2
                    ? photoDrugs
                    : tests.filter((q) => q.t === i);
            const ok = qs.filter((x) => db.stats[x.id]?.ok).length;
            return (
              <div key={t}>
                <div className="row">
                  <b>{t}</b>
                  <span>
                    {ok} / {qs.length}
                  </span>
                </div>
                <Line a={ok} b={qs.length} />
              </div>
            );
          })}
        </div>
        <h2>Последние попытки</h2>
        {!db.history.length && (
          <p>Здесь появятся завершённые серии и экзамены.</p>
        )}
        {db.history.map((h) => (
          <div className="row rule" key={h.date}>
            <div>
              <b>{h.label}</b>
              <small>{new Date(h.date).toLocaleString("ru-RU")}</small>
            </div>
            <strong>
              {h.score} / {h.max}
              {h.partial ? "*" : ""}
            </strong>
          </div>
        ))}
        {db.history.some((h) => h.partial) && (
          <small>* Письменные части оценены не полностью.</small>
        )}
      </section>
    );
  }
  function runner(r) {
    const i = r.index,
      id = r.ids[i],
      q = byId[id],
      multi = q.m && r.key !== "exam",
      ans = r.input[id] || [],
      checked = id in r.points,
      isExam = r.key === "exam",
      last = i === r.ids.length - 1,
      visual = !!q.visual,
      openCard = r.reveal === id || checked;
    const n = r.ids.filter((k) =>
      isExam ? answered(r, k) : k in r.points,
    ).length;
    function select(index) {
      if (checked) return;
      edit(
        (t) =>
          (t.input[id] = multi
            ? ans.includes(index)
              ? ans.filter((j) => j !== index)
              : [...ans, index]
            : [index]),
      );
    }
    function grade(ok) {
      edit((t, d) => {
        if (!(id in t.points)) {
          t.points[id] = +ok;
          logScore(d, id, ok);
        }
      });
    }
    function next() {
      if (!isExam && n === r.ids.length) {
        finish();
        return;
      }
      if (last) {
        if (isExam) show("finish");
        else if (n === r.ids.length) finish();
        else jump(r.ids.findIndex((k) => !(k in r.points)));
      } else jump(i + 1);
    }
    return (
      <section className="inner stack">
        <div className="row topLine">
          <button className="text" onClick={() => go("home")}>
            <ArrowLeft size={18} />
            {isExam ? "На главную" : "Сохранить и выйти"}
          </button>
          {isExam ? (
            <>
              <b className={"timer " + (seconds < 300 ? "low" : "")}>
                <Clock3 size={18} />
                {clock}
              </b>
              <button
                className="secondary compact"
                onClick={() => show("finish")}
              >
                Сдать
              </button>
            </>
          ) : (
            <small>Верно · {sum(r)}</small>
          )}
        </div>
        <div>
          <div className="row">
            <b>{r.label}</b>
            <button
              title="Навигация по заданиям"
              className="text"
              onClick={() => show("map")}
            >
              <Grid3X3 size={18} />
              {i + 1} / {r.ids.length}
            </button>
          </div>
          <Line a={n} b={r.ids.length} />
        </div>
        {isExam && (
          <div className="chips tabs">
            {["Тесты", "Задача", "Препарат"].map((v, j) => (
              <button
                key={v}
                className={(i < 30 ? 0 : i - 29) === j ? "selected" : ""}
                onClick={() => jump(j ? 29 + j : Math.min(i, 29))}
              >
                {v}
              </button>
            ))}
          </div>
        )}
        <article key={id} className="card problem stack">
          <div className="row">
            <small className="eyebrow">
              {isExam
                ? q.o
                  ? "Тест " + (i + 1)
                  : q.name
                    ? "Макропрепарат · 20 баллов"
                    : "Задача · 50 баллов"
                : book(id)}
            </small>
            {markButton(id)}
          </div>
          <h3>{q.name && !q.visual ? q.name : q.s}</h3>
          {r.changedCase && i === 30 && (
            <small>
              Задача в этом билете заменена после обновления банка. Остальные
              ответы сохранены.
            </small>
          )}
          {q.partial && (
            <small>Фрагмент задачи · {q.loc.split(" · ")[0]}</small>
          )}
          {r.earlier?.includes(id) && (
            <small>
              Формулировка обновлена после вашей попытки. Сохранён ответ из
              предыдущей версии.
            </small>
          )}
          {q.o ? (
            <>
              <small>
                {multi
                  ? "Выберите все подходящие варианты"
                  : "Выберите один вариант"}
              </small>
              <div className={q.fig ? "options figures" : "options"}>
                {r.orders[id].map((j, z) => {
                  const sel = ans.includes(j),
                    right = checked && q.a.includes(j);
                  return (
                    <button
                      key={j}
                      className={
                        "option " +
                        (right
                          ? "right"
                          : sel
                            ? checked
                              ? "wrong"
                              : "chosen"
                            : "")
                      }
                      aria-pressed={sel}
                      disabled={checked}
                      onClick={() => select(j)}
                    >
                      <span className={multi ? "square" : ""}>
                        {letters[z]}
                      </span>
                      {q.fig ? <Figure q={q} j={j} /> : q.o[j]}
                      {right ? <Check /> : checked && sel ? <X /> : null}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {q.recall && (
                <small>
                  Самопроверка · В сборнике нет вариантов на выбор. Вспомните
                  ответ и сверьтесь с ключом.
                </small>
              )}
              {q.visual && <Photo q={q} zoom={zoom} />}
              {!visual && q.name && !openCard && (
                <p>Вспомните состав и применение препарата.</p>
              )}
              {(q.name ? fields : ["Ваш ответ"]).map((v, j) =>
                !visual && q.name && !j ? null : (
                  <label className="field" key={j}>
                    {v}
                    <textarea
                      rows={q.name || q.recall ? 2 : 6}
                      placeholder={
                        isExam
                          ? "Введите ответ…"
                          : "Можно ответить устно или записать здесь…"
                      }
                      readOnly={openCard}
                      value={ans[j] || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        edit((t) => {
                          const a = t.input[id] || [];
                          a[j] = value;
                          t.input[id] = a;
                        });
                      }}
                    />
                  </label>
                ),
              )}
            </>
          )}
          {checked && (
            <b
              role="status"
              className={"result " + (r.points[id] ? "yes" : "no")}
            >
              {r.points[id] ? <CheckCircle2 /> : <XCircle />}
              {q.o
                ? r.points[id]
                  ? "Верно"
                  : "Есть ошибка"
                : r.points[id]
                  ? "Знаю"
                  : "Добавлено в повторение"}
            </b>
          )}
          {openCard && <Key q={q} />}
          {!q.o && openCard && !checked && (
            <div className="actions">
              <button className="secondary" onClick={() => grade(false)}>
                <RotateCcw size={17} />
                Повторить
              </button>
              <button className="primary" onClick={() => grade(true)}>
                <Check size={18} />
                Знаю
              </button>
            </div>
          )}
        </article>
        <div className="row navButtons">
          <button
            className="secondary"
            disabled={!i}
            onClick={() => jump(i - 1)}
          >
            <ArrowLeft size={18} />
            Назад
          </button>
          {isExam || checked ? (
            <button className="primary" onClick={next}>
              {!isExam && n === r.ids.length
                ? "Итоги"
                : last
                  ? isExam
                    ? "Сдать билет"
                    : n === r.ids.length
                      ? "Итоги"
                      : "К пропущенным"
                  : "Дальше"}
              <ArrowRight size={19} />
            </button>
          ) : q.o ? (
            <button
              className="primary"
              disabled={!ans.length}
              onClick={() => grade(correct(q, ans))}
            >
              Проверить <Check size={18} />
            </button>
          ) : !openCard ? (
            <button
              className="primary"
              onClick={() => edit((t) => (t.reveal = id))}
            >
              Показать ответ
            </button>
          ) : null}
        </div>
        {isExam && <small>Таймер идёт, даже если вы закроете страницу.</small>}
      </section>
    );
  }
  function results(r) {
    const isExam = r.key === "exam",
      all = Object.keys(r.points).length === r.ids.length;
    const bad = r.ids.filter(
      (id) =>
        id !== "archived" &&
        id in r.points &&
        r.points[id] < (isExam ? weight(id) : 1),
    );
    const total = isExam ? 100 : r.ids.length;
    return (
      <section className="inner stack">
        <button className="text" onClick={() => go("home")}>
          <ArrowLeft size={18} />
          Главная
        </button>
        <div className="card problem stack">
          <span className="eyebrow">
            {r.label}
            {r.timeout ? " · время истекло" : ""}
          </span>
          <h1>
            {sum(r)} из {total}
          </h1>
          <Line a={sum(r)} b={total} />
          {isExam ? (
            <>
              <p>
                Тесты ·{" "}
                {r.ids.slice(0, 30).reduce((a, id) => a + r.points[id], 0)} из
                30　 Задача · {r.points[r.ids[30]] ?? "—"} из 50　 Препарат ·{" "}
                {r.points[r.ids[31]] ?? "—"} из 20
              </p>
              <p>
                {all
                  ? "Учебный результат за билет с учётом самооценки."
                  : r.ids.includes("archived")
                    ? "Архивный билет. Сохранены только выставленные баллы."
                    : "Промежуточный результат. Оцените обе письменные части ниже."}
              </p>
            </>
          ) : (
            <p>
              Верных ответов ·{" "}
              {(Math.floor((sum(r) * 1000) / total) / 10).toLocaleString(
                "ru-RU",
              )}
              %
            </p>
          )}
          <div className="actions">
            {!!bad.length && (
              <button
                className="secondary"
                onClick={() =>
                  launch(
                    "errors",
                    bad.map((id) => byId[id]),
                  )
                }
              >
                Повторить ошибки · {bad.length}
              </button>
            )}
            {all && (
              <button
                className="primary"
                onClick={() =>
                  isExam
                    ? show("exam")
                    : launch(
                        r.key,
                        r.ids.map((id) => byId[id]),
                        r.label,
                        false,
                        r.flash,
                      )
                }
              >
                Ещё раз
                <RotateCcw size={17} />
              </button>
            )}
          </div>
        </div>
        {isExam &&
          r.ids.slice(30).map((id) => {
            if (id === "archived")
              return (
                <article key={id} className="card problem stack">
                  <h2>Задача снята с публикации</h2>
                  <p>
                    Оценка в старом билете — {r.points[id] ?? "не выставлена"}.{" "}
                    {r.input[id]?.[0]}
                  </p>
                </article>
              );
            const q = byId[id],
              max = weight(id),
              a = r.input[id] || [];
            return (
              <article className="stack card problem" key={id}>
                <div className="row">
                  <h2>{book(id)}</h2>
                  {markButton(id)}
                </div>
                <h3>{q.name && !q.visual ? q.name : q.s}</h3>
                <div>
                  <small>Ваш ответ</small>
                  {(q.name ? fields : [""]).map((v, j) =>
                    q.name && !j && !a[0] ? null : (
                      <p key={j}>
                        {v && v + " — "}
                        {a[j]?.trim() || "Пропущено"}
                      </p>
                    ),
                  )}
                </div>
                <Key q={q} />
                <label className="field">
                  Самооценка от 0 до {max}
                  <select
                    value={r.points[id] ?? ""}
                    onChange={(ev) => {
                      const score = +ev.target.value;
                      const projected = {
                        ...r,
                        points: { ...r.points, [id]: score },
                      };
                      const warn =
                        !r.verdictShown &&
                        verdictScore(projected, byId) !== null;
                      if (warn) show("verdict");
                      edit((t, d) => {
                        const old = t.points[id];
                        if (old !== undefined) {
                          d.stats[id].n--;
                          d.stats[id].right -= Number(old === max);
                        }
                        t.points[id] = score;
                        if (warn) t.verdictShown = true;
                        logScore(d, id, score === max);
                        record(d, t);
                      });
                    }}
                  >
                    <option value="" disabled>
                      Выберите балл
                    </option>
                    {Array.from({ length: max + 1 }, (_, i) => (
                      <option
                        key={i}
                        value={i}
                        disabled={!!i && !answered(r, id)}
                      >
                        {i}
                      </option>
                    ))}
                  </select>
                </label>
                {!answered(r, id) && (
                  <small>Письменный ответ не дан. Доступно 0 баллов.</small>
                )}
              </article>
            );
          })}
        <h2 tabIndex={-1} id="review">
          Разбор ответов
        </h2>
        {!!r.earlier?.length && (
          <small>
            В этой попытке есть ответы из предыдущей версии. Обновлены задания{" "}
            {r.earlier.join(", ")}.
          </small>
        )}
        {r.ids.map((id, i) =>
          isExam && i >= 30 ? null : (
            <details className="card listItem" key={id}>
              <summary className={r.points[id] ? "yes" : "no"}>
                {r.points[id] ? "✓" : "×"}　{i + 1}.{" "}
                {byId[id].name || byId[id].s}
              </summary>
              {byId[id].visual && <Photo q={byId[id]} zoom={zoom} />}
              <Key q={byId[id]} ans={r.input[id]} review />
              {markButton(id)}
            </details>
          ),
        )}
        <button className="secondary" onClick={() => go("home")}>
          На главную
        </button>
      </section>
    );
  }
  function popup() {
    if (modal === "verdict") {
      const score = verdictScore(active, byId);
      return (
        <div className="verdict">
          <img src={verdict} alt="Ассистент Чумарев выносит шуточный вердикт" />
          <div>
            <span>{score?.toLocaleString("ru-RU")} из 100</span>
            <h2 id="verdict-title">
              Вы опозорили кафедру.
              <br />
              Вы будете расстреляны.
            </h2>
            <button
              className="primary"
              onClick={() => {
                close();
                requestAnimationFrame(() => {
                  const review = document.getElementById("review");
                  review?.focus({ preventScroll: true });
                  review?.scrollIntoView({
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  });
                });
              }}
            >
              К разбору ответов <ArrowRight size={18} />
            </button>
          </div>
        </div>
      );
    }

    if (["welcome", "first", "splash"].includes(modal))
      return (
        <div className="welcome">
          <div className="portrait">
            <img src={portrait} alt="Ассистент Чумарев Н. С." />
          </div>
          <div className="greet stack">
            <Brand />
            <h2>
              Добро пожаловать на сервер <span>Безумная Микробиология.</span>
            </h2>
            <p>
              Данный тренажер был создан для подготовки к экзамену по
              микробиологии.
            </p>
            <p>
              Если у Вас есть новые задания или другая уникальная информация -
              напишите мне в телеграме
            </p>
            <TG />
            {modal === "first" && (
              <button
                className="primary"
                onClick={() => {
                  mutate((d) => (d.seen = true));
                  close();
                }}
              >
                Начать подготовку <ArrowRight size={18} />
              </button>
            )}
            {modal === "splash" && <div className="loading" />}
          </div>
        </div>
      );
    if (modal === "method") return <Method />;
    if (modal === "settings")
      return (
        <div className="stack">
          <h2>Настройки</h2>
          {[
            ["shuffle", "Перемешивать варианты в новых сериях"],
            ["large", "Увеличить текст заданий"],
          ].map(([k, v]) => (
            <label key={k} className="row rule">
              {v}
              <input
                type="checkbox"
                checked={db[k]}
                onChange={() => mutate((d) => (d[k] = !d[k]))}
              />
            </label>
          ))}
          <button className="secondary" onClick={() => show("welcome")}>
            Посмотреть приветствие
          </button>
          <button className="secondary" onClick={() => show("method")}>
            Методика экзамена
          </button>
          <small>
            {tests.filter((q) => q.o).length} тестов с вариантами,{" "}
            {tests.filter((q) => q.recall).length} задания для самопроверки,{" "}
            {cases.length} задач, {drugs.length} препаратов. Ключи из учебных
            материалов и Quizlet. Ссылки приведены у разобранных вопросов.
            Материал для учёбы, не руководство по лечению.
          </small>
          <button className="text no" onClick={() => show("reset")}>
            Сбросить прогресс
          </button>
        </div>
      );
    if (modal === "reset")
      return (
        <div className="stack">
          <h2>Сбросить прогресс?</h2>
          <p>
            Все попытки, закладки и результаты в этом браузере будут удалены.
          </p>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Отмена
            </button>
            <button
              className="primary"
              onClick={() => {
                set({ ...empty(), seen: true, taught: db.taught });
                go("home");
              }}
            >
              Сбросить
            </button>
          </div>
        </div>
      );
    if (modal === "exam")
      return (
        <div className="stack">
          <Method />
          {exam?.done && (
            <small>
              Новый билет заменит предыдущий разбор. Балл сохранится в истории.
            </small>
          )}
          <button className="primary" onClick={startExam}>
            Начать · 55 минут <ArrowRight size={18} />
          </button>
        </div>
      );
    if (modal === "replace")
      return (
        <div className="stack">
          <h2>Есть начатая серия</h2>
          <p>
            Можно продолжить её или начать новую серию в этом режиме. Уже
            проверенные ответы останутся в статистике.
          </p>
          <div className="actions">
            <button className="primary" onClick={() => resume(pending.k)}>
              Продолжить
            </button>
            <button
              className="secondary"
              onClick={() =>
                launch(
                  pending.k,
                  pending.arr,
                  pending.label,
                  true,
                  pending.flash,
                  pending.drill,
                )
              }
            >
              Начать новую
            </button>
          </div>
        </div>
      );
    if (modal === "finish")
      return (
        <div className="stack">
          <h2>Сдать билет?</h2>
          <p>
            Заданий без ответа ·{" "}
            {active.ids.filter((id) => !answered(active, id)).length} из 32.
            После сдачи изменить ответы будет нельзя.
          </p>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Вернуться
            </button>
            <button className="primary" onClick={finish}>
              Сдать билет
            </button>
          </div>
        </div>
      );
    if (modal === "map")
      return (
        <div className="stack">
          <h2>Навигация</h2>
          <small>
            Нажмите номер задания. Цветом отмечены пройденные задания.
          </small>
          <button
            className="text"
            onClick={() => {
              const i = active.ids.findIndex((id) =>
                active.key === "exam"
                  ? !answered(active, id)
                  : !(id in active.points),
              );
              if (i >= 0) jump(i);
              else show("");
            }}
          >
            К первому пропуску <ArrowRight size={16} />
          </button>
          <div className="map">
            {active.ids.map((id, i) => (
              <button
                className={
                  (active.index === i ? "here " : "") +
                  (active.key === "exam"
                    ? answered(active, id)
                      ? "chosen"
                      : ""
                    : id in active.points
                      ? active.points[id]
                        ? "right"
                        : "wrong"
                      : "")
                }
                key={id}
                onClick={() => jump(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      );
    const pool =
      modal === "topics"
        ? tests.filter((q) => q.t === topic)
        : modal === "case"
          ? cases
          : modal === "photo"
            ? photoDrugs
            : drugs;
    const title = modal === "topics" ? topics[topic] : names[modal];
    return (
      <Series
        mode={modal}
        db={db}
        title={title}
        pool={pool}
        onStart={(arr, flash, drill) =>
          launch(
            flash ? "cards-" + modal : modal,
            arr,
            title + (flash ? " · Карточки" : ""),
            false,
            flash,
            drill,
          )
        }
      >
        {continuation(modal)}
        {continuation("cards-" + modal)}
      </Series>
    );
  }
  return (
    <div className={"wrap " + (db.large ? "large" : "")}>
      <header>
        <button className="brand" onClick={() => go("home")}>
          <Brand />
          <span>
            Безумная
            <br />
            Микробиология
          </span>
        </button>
        <nav aria-label="Основная навигация">
          {[
            ["home", "Главная"],
            ["topics", "Темы"],
            ["marathon", "Марафон"],
            ["progress", "Прогресс"],
          ].map(([k, v]) => (
            <button
              aria-current={
                page === k || page === target(k) ? "page" : undefined
              }
              key={k}
              onClick={() => (k === "home" ? go(k) : open(k))}
            >
              {v}
            </button>
          ))}
        </nav>
        <div className="tools">
          <Icon
            label="Закладки"
            icon={Bookmark}
            active={page === "saved"}
            onClick={() => go("saved")}
          />
          <Icon
            label="Настройки"
            icon={Settings}
            onClick={() => show("settings")}
          />
        </div>
      </header>
      {failed && (
        <p role="alert" className="no">
          Браузер заблокировал сохранение. Прогресс доступен только до закрытия
          страницы.
        </p>
      )}
      {exam && !exam.done && page !== "exam" && page !== "home" && (
        <button className="timer alert" onClick={() => resume("exam")}>
          <Clock3 size={17} /> Вернуться к экзамену · {clock}
        </button>
      )}
      <main key={"page-" + page} className={page === "home" ? "homepage" : ""}>
        {active ? (
          active.flash && !active.done ? (
            <Deck
              key={active.date}
              {...{
                db,
                edit,
                byId,
                markButton,
                logScore,
                mix,
                Photo,
                zoom,
                Modal,
              }}
              blocked={!!modal || !!zoomId}
              r={active}
              home={() => go("home")}
            />
          ) : active.done ? (
            results(active)
          ) : (
            runner(active)
          )
        ) : page === "topics" ? (
          topicPage()
        ) : page === "progress" ? (
          progress()
        ) : counts[page] ? (
          collection(page)
        ) : (
          home()
        )}
      </main>
      <footer>
        <span>Новые задания или вопросы?</span>
        <TG />
      </footer>
      {modal && (
        <Modal
          key={modal}
          labelledBy={modal === "verdict" ? "verdict-title" : undefined}
          close={close}
          locked={modal === "first"}
          wide={["welcome", "first", "splash"].includes(modal)}
        >
          {popup()}
        </Modal>
      )}
      {zoomId && (
        <Modal wide close={() => zoom(null)}>
          <img
            className={"largePhoto " + (zoomId === 14 ? "turn" : "")}
            src={photos[zoomId]}
            alt="Упаковка препарата крупным планом"
          />
        </Modal>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
