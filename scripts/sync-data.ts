// Pulls two published Google Sheets (CSV).
// Gifts become data/holdings.json. Feelings are never saved: finished days
// are aggregated and appended to data/history.json, which never changes
// existing days.
// Holdings come from one of two places:
//   GIFTS_CSV_URL (hand-kept): columns date, giver, receiver, note, oldest first.
//     Also needs ADMIN_NAME (the treasury person). MAX_SUPPLY defaults to 100.
//   HOLDINGS_CSV_URL: columns person, coins. The Slack job (update-ledger.ts) writes it.
// FEELINGS_CSV_URL: Google Forms responses. Column 1 is the timestamp,
// column 2 is the feeling, column 3 is the 1-10 intensity.
import { readFile, writeFile } from "node:fs/promises";

import { extendHistory } from "../src/coinValue.ts";
import type { FeelingEntry, ValuePoint } from "../src/types.ts";
import { resolveGifts } from "./gifts.ts";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** Accepts Forms "M/D/YYYY H:MM:SS" or ISO and returns YYYY-MM-DD. */
function toIsoDate(stamp: string): string {
  const us = stamp.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (us)
    return `${us[3]}-${us[1]!.padStart(2, "0")}-${us[2]!.padStart(2, "0")}`;
  const iso = stamp.match(/^\d{4}-\d{2}-\d{2}/);
  if (iso) return iso[0];
  throw new Error(`Unreadable date: ${stamp}`);
}

/** Sheets exports formatted numbers, such as "1,000.00". */
function toNumber(text: string, person: string): number {
  const n = Number(text.replace(/,/g, "").trim());
  if (!Number.isFinite(n)) {
    throw new Error(`Bad coin count for ${person}: "${text}"`);
  }
  return n;
}

async function fetchRows(envName: string): Promise<string[][]> {
  const url = process.env[envName];
  if (!url) throw new Error(`${envName} is not set`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${envName}: HTTP ${res.status}`);
  return parseCsv(await res.text()).slice(1); // drop header
}

async function save(out: string, data: unknown[]) {
  await writeFile(out, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`${out}: ${data.length} rows`);
}

if (process.env["GIFTS_CSV_URL"]) {
  const adminName = process.env["ADMIN_NAME"];
  if (!adminName) throw new Error("ADMIN_NAME is not set");
  const { holdings, rejected } = resolveGifts(
    await fetchRows("GIFTS_CSV_URL"),
    {
      adminName,
      maxSupply: Number(process.env["MAX_SUPPLY"] || 100),
    },
  );
  for (const r of rejected)
    console.log(`gifts row ${r.row} ignored: ${r.reason}`);
  await save("data/holdings.json", holdings);
} else {
  await save(
    "data/holdings.json",
    (await fetchRows("HOLDINGS_CSV_URL")).map(([person, coins]) => ({
      person: person!.trim(),
      coins: toNumber(coins!, person!),
    })),
  );
}

const feelings: FeelingEntry[] = (await fetchRows("FEELINGS_CSV_URL")).map(
  ([stamp, feeling, intensity]) => ({
    date: toIsoDate(stamp!),
    feeling: feeling!.trim().toLowerCase(),
    ...(intensity?.trim() && { intensity: Number(intensity) }),
  }),
);
const existing: ValuePoint[] = JSON.parse(
  await readFile("data/history.json", "utf8"),
);
// A day is final after local midnight. Set SITE_TIMEZONE to change the zone.
const timeZone = process.env["SITE_TIMEZONE"] || "America/Chicago";
const today = new Date().toLocaleDateString("en-CA", { timeZone });
const history = extendHistory(
  existing,
  feelings,
  today,
  process.env["WEIGHT_SALT"] || "",
);
await save("data/history.json", history);
console.log(`history: ${history.length - existing.length} new day(s)`);
