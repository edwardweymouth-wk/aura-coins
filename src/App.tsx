import feelings from "../data/feelings.json";
import holdings from "../data/holdings.json";
import { buildHistory, toTrend } from "./coinValue.ts";
import type { FeelingEntry, Holding, Trend } from "./types.ts";

const ARROW: Record<Trend, string> = {
  rising: "▲ rising",
  steady: "▬ steady",
  falling: "▼ falling",
};

const history = buildHistory(feelings as FeelingEntry[]);
const latest = history.at(-1);
const value = latest?.value ?? 100;
const trend = toTrend(latest?.change ?? 0);
const board = [...(holdings as Holding[])].sort((a, b) => b.coins - a.coins);

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2 });

function Chart() {
  if (history.length < 2) return null;
  const w = 600;
  const h = 120;
  const values = history.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = history
    .map((p, i) => {
      const x = (i / (history.length - 1)) * w;
      const y = h - ((p.value - min) / span) * (h - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Coin value over time">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export function App() {
  return (
    <main>
      <h1>Aura Coins</h1>
      <p className="sub">One coin. Its value follows how Workiva feels.</p>
      <section className="price">
        <div className="value">{fmt(value)}</div>
        <div className={trend}>
          {ARROW[trend]}
          {latest
            ? ` (${latest.change >= 0 ? "+" : ""}${fmt(latest.change * 100)}% on ${latest.date})`
            : ""}
        </div>
        <div className={trend}>
          <Chart />
        </div>
      </section>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Person</th>
            <th>Coins</th>
            <th>Worth</th>
          </tr>
        </thead>
        <tbody>
          {board.map((h, i) => (
            <tr key={h.person}>
              <td>{i + 1}</td>
              <td>{h.person}</td>
              <td>{h.coins}</td>
              <td>{fmt(h.coins * value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
