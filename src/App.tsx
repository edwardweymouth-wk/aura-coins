import history from "../data/history.json";
import holdings from "../data/holdings.json";
import type { Holding, ValuePoint } from "./types.ts";
import { ValueCard } from "./ValueCard.tsx";

const series = history as ValuePoint[];
const board = [...(holdings as Holding[])].sort((a, b) => b.coins - a.coins);

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const value = series.at(-1)?.value ?? 100;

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

      <ValueCard series={series} />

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
