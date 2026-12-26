import React from "react";

const labels = {
  diplo: "Две округлые клетки обращены вогнутыми сторонами друг к другу",
  pneumo: "Две ланцетовидные клетки окружены общей капсулой",
  chain: "Цепочка из шести округлых клеток",
  rods: "Короткие прямые палочки",
  grape: "Скопление округлых клеток",
  bud: "Крупные овальные почкующиеся клетки и псевдогифы с перетяжками",
  amoeba: "Клетка неправильной формы с широкими выростами",
  spiral: "Длинные спиралевидные клетки",
  flagellate: "Грушевидная клетка с двумя ядрами и жгутиками",
  cyst: "Округлая клетка с плотной оболочкой и несколькими ядрами",
};

function Shape({ kind }) {
  switch (kind) {
    case "diplo":
      return (
        <g transform="rotate(-18 70 40)">
          <path d="M66 21C25 7 25 73 66 59 Q58 40 66 21Z M74 21C115 7 115 73 74 59 Q82 40 74 21Z" />
        </g>
      );
    case "pneumo":
      return (
        <g transform="rotate(18 70 40)">
          <ellipse
            cx="70"
            cy="40"
            rx="54"
            ry="26"
            fillOpacity=".08"
            strokeOpacity=".6"
          />
          <path d="M27 40 Q52 11 67 31 V49 Q52 69 27 40Z M113 40 Q88 11 73 31 V49 Q88 69 113 40Z" />
        </g>
      );
    case "chain":
      return (
        <>
          {[33, 29, 30, 37, 44, 47].map((y, i) => (
            <circle key={i} cx={22 + i * 19} cy={y} r={8.5} />
          ))}
        </>
      );
    case "rods":
      return (
        <>
          {[
            [40, 27, 40],
            [70, 48, 120],
            [99, 32, 55],
            [36, 57, -12],
            [103, 59, -10],
          ].map(([x, y, a]) => (
            <rect
              key={x}
              x={x - 16}
              y={y - 5.5}
              width="32"
              height="11"
              rx="5.5"
              transform={`rotate(${a} ${x} ${y})`}
            />
          ))}
        </>
      );
    case "grape":
      return (
        <>
          {[
            [60, 16],
            [78, 19],
            [96, 25],
            [44, 27],
            [61, 34],
            [80, 37],
            [98, 45],
            [48, 46],
            [67, 52],
            [87, 60],
            [31, 42],
            [53, 63],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r={8} />
          ))}
        </>
      );
    case "bud":
      return (
        <>
          {[
            [28, 50, 12, 10],
            [44, 38, 7, 6],
            [66, 51, 17, 8],
            [93, 34, 15, 7],
            [114, 20, 10, 7],
            [94, 54, 9, 7],
            [104, 64, 5, 4],
            [33, 18, 8, 7],
          ].map(([x, y, a, b]) => (
            <ellipse
              key={x}
              cx={x}
              cy={y}
              rx={a}
              ry={b}
              transform={`rotate(-31 ${x} ${y})`}
            />
          ))}
        </>
      );
    case "amoeba":
      return (
        <>
          <path d="M48 13 Q56 5 66 17 C84 33 97 5 110 17 C123 32 91 33 94 44 Q95 51 115 58 C117 73 94 65 84 60 C64 48 57 78 43 68 C34 58 47 50 30 48 Q13 46 21 34 C32 24 50 36 48 13Z" />
          <circle cx="65" cy="40" r="10" />
          <circle cx="65" cy="40" r="2" fill="currentColor" />
          <circle cx="49" cy="40" r="4" />
        </>
      );
    case "spiral":
      return (
        <g fill="none" strokeWidth="4">
          <path d="M18 25q9 -22 18 0t18 0t18 0t18 0t18 0t18 0 M22 55q9 -22 18 0t18 0t18 0t18 0t18 0" />
        </g>
      );
    case "flagellate":
      return (
        <>
          <path d="M69 62C0 -9 140 -9 69 62Z" />
          <circle cx="60" cy="28" r="6" />
          <circle cx="78" cy="28" r="6" />
          <path
            fill="none"
            d="M48 31Q25 37 34 66 M90 31Q113 37 104 66 M62 53Q53 64 58 73 M76 53Q85 64 80 73"
          />
        </>
      );
    case "cyst":
      return (
        <>
          <circle cx="70" cy="40" r="31" />
          <circle cx="70" cy="40" r="27" fill="none" />
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={59 + 22 * (i % 2)}
              cy={30 + 20 * Math.floor(i / 2)}
              r="6"
            />
          ))}
        </>
      );
  }
}
export default function Figure({ q, j }) {
  const kind = q.fig[j];
  return (
    <svg
      className="specimen"
      viewBox="0 0 140 80"
      role="img"
      aria-label={labels[kind]}
      stroke="currentColor"
      fill="currentColor"
      fillOpacity=".36"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Shape kind={kind} />
    </svg>
  );
}
