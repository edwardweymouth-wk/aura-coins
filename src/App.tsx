import history from "../data/history.json";
import holdings from "../data/holdings.json";
import { toTrend } from "./coinValue.ts";
import type { Holding, Trend, ValuePoint } from "./types.ts";

const ARROW: Record<Trend, { symbol: string; label: string }> = {
  rising: { symbol: "▲", label: "rising" },
  steady: { symbol: "▬", label: "steady" },
  falling: { symbol: "▼", label: "falling" },
};

const series = history as ValuePoint[];
const latest = series.at(-1);
const value = latest?.value ?? 100;
const trend = toTrend(latest?.change ?? 0);
const board = [...(holdings as Holding[])].sort((a, b) => b.coins - a.coins);

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2 });

function Chart() {
  if (series.length < 2) return null;
  const w = 600;
  const h = 120;
  const values = series.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const line = series
    .map((p, i) => {
      const x = (i / (series.length - 1)) * w;
      const y = h - ((p.value - min) / span) * (h - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Coin value over time">
      <polyline
        points={line}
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
      <header>
        <img
          className="logo"
          src={`${import.meta.env.BASE_URL}logo.webp`}
          alt="Aura Coins logo"
          width="200"
          height="200"
        />
        <h1>Aura Coins</h1>
        <p className="sub">One Coin. Many Feels.</p>
        <div className="rule" aria-hidden="true">
          <span />
          <i />
          <span />
        </div>
      </header>

      <section className="frame">
        <div className="inner price">
          <div className="label">Current value</div>
          <div className="value">{fmt(value)}</div>
          <div className={`change ${trend}`}>
            <span className="arrow" aria-hidden="true">
              {ARROW[trend].symbol}
            </span>{" "}
            {ARROW[trend].label}
            {latest
              ? ` · ${latest.change >= 0 ? "+" : ""}${fmt(latest.change * 100)}% on ${latest.date}`
              : " · no finished days yet"}
          </div>
          <div className={trend}>
            <Chart />
          </div>
        </div>
      </section>

      <section className="frame">
        <div className="inner">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Person</th>
                <th className="num">Coins</th>
                <th className="num">Aura</th>
              </tr>
            </thead>
            <tbody>
              {board.map((h, i) => (
                <tr key={h.person}>
                  <td>{i + 1}</td>
                  <td>{h.person}</td>
                  <td className="num">{fmt(h.coins)}</td>
                  <td className="num">{fmt(h.coins * value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
