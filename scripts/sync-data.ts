// Pulls two published Google Sheet tabs (CSV) into data/*.json.
// Env: COINS_CSV_URL, EMOTIONS_CSV_URL. Columns match the JSON keys.
import { writeFile } from "node:fs/promises";

function parseCsv(text: string): Record<string, string>[] {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const keys = header!.split(",").map((k) => k.trim());
  return rows.map((row) => {
    const cells = row.split(",");
    return Object.fromEntries(keys.map((k, i) => [k, cells[i]?.trim() ?? ""]));
  });
}

async function pull(
  envName: string,
  out: string,
  map: (r: Record<string, string>) => unknown,
) {
  const url = process.env[envName];
  if (!url) throw new Error(`${envName} is not set`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${envName}: HTTP ${res.status}`);
  const rows = parseCsv(await res.text()).map(map);
  await writeFile(out, `${JSON.stringify(rows, null, 2)}\n`);
  console.log(`${out}: ${rows.length} rows`);
}

await pull("COINS_CSV_URL", "data/coins.json", (r) => ({
  date: r["date"],
  person: r["person"],
  amount: Number(r["amount"]),
  reason: r["reason"],
}));
await pull("EMOTIONS_CSV_URL", "data/emotions.json", (r) => ({
  date: r["date"],
  person: r["person"],
  emotion: r["emotion"],
}));
