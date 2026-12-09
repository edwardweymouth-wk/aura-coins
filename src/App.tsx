import coins from "../data/coins.json";
import emotions from "../data/emotions.json";
import { buildStandings } from "./standings.ts";
import type { CoinEntry, EmotionEntry, Trend } from "./types.ts";

const ARROW: Record<Trend, string> = {
  rising: "▲ rising",
  steady: "▬ steady",
  falling: "▼ falling",
};

const standings = buildStandings(
  coins as CoinEntry[],
  emotions as EmotionEntry[],
);

export function App() {
  return (
    <main>
      <h1>Aura Coins</h1>
      <p className="sub">Who holds the aura, and where it is headed.</p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Person</th>
            <th>Coins</th>
            <th>Trend</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr key={s.person}>
              <td>{i + 1}</td>
              <td>{s.person}</td>
              <td>{s.balance}</td>
              <td className={s.trend}>{ARROW[s.trend]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
