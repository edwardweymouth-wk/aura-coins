import { toTrend } from "./coinValue.ts";
import type { Trend, ValuePoint } from "./types.ts";

import "./ValueCard.css";

const ARROW: Record<Trend, { symbol: string; label: string }> = {
  rising: { symbol: "▲", label: "rising" },
  steady: { symbol: "▬", label: "steady" },
  falling: { symbol: "▼", label: "falling" },
};

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2 });

function Chart({ series }: { series: ValuePoint[] }) {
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

/** Current coin value, day change, and history chart. */
export function ValueCard({ series }: { series: ValuePoint[] }) {
  const latest = series.at(-1);
  const value = latest?.value ?? 100;
  const trend = toTrend(latest?.change ?? 0);
  const { symbol, label } = ARROW[trend];

  return (
    <section className={`frame card--${trend}`} aria-label="Coin value">
      <div className="inner price">
        <div className="label">Current value</div>
        <div className="value">{fmt(value)}</div>
        <div className={`change ${trend}`}>
          <span className="arrow" aria-hidden="true">
            {symbol}
          </span>{" "}
          {label}
          {latest
            ? ` · ${latest.change >= 0 ? "+" : ""}${fmt(latest.change * 100)}% on ${latest.date}`
            : " · no finished days yet"}
        </div>
        <div className={trend}>
          <Chart series={series} />
        </div>
      </div>
    </section>
  );
}
