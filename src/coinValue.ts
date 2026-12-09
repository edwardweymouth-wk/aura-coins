import type { FeelingEntry, Trend, ValuePoint } from "./types.ts";

export const START_VALUE = 100;
/** Largest possible one-day move, as a fraction of the value. */
export const MAX_DAILY_MOVE = 0.1;
/** A day's move smaller than this counts as steady. */
export const STEADY_BAND = 0.005;

/** FNV-1a string hash to a 32-bit seed. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: small seeded PRNG that returns numbers in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The value of a feeling on a given day, in [-1, 1].
 * Seeded by date + feeling, so every visitor sees the same result and the
 * value of a feeling changes from day to day.
 */
export function feelingWeight(date: string, feeling: string): number {
  const rand = mulberry32(hash(`${date}|${feeling.trim().toLowerCase()}`));
  return rand() * 2 - 1;
}

export const DEFAULT_INTENSITY = 5;

/** Intensity 1-10 scales a response's weight from 0.1 to 1. */
function intensityFactor(intensity: number | undefined): number {
  const n = Math.min(10, Math.max(1, intensity ?? DEFAULT_INTENSITY));
  return n / 10;
}

/** Mean intensity-scaled feeling weight of one day's responses, as a coin value change. */
export function dailyChange(date: string, entries: FeelingEntry[]): number {
  if (entries.length === 0) return 0;
  const mean =
    entries.reduce(
      (sum, e) =>
        sum + feelingWeight(date, e.feeling) * intensityFactor(e.intensity),
      0,
    ) / entries.length;
  return mean * MAX_DAILY_MOVE;
}

/**
 * Adds one point per finished day (date < today) that is newer than the last
 * point in `history`. Existing points never change, so the history stays fixed
 * even if the algorithm is tuned or the sheet is edited later.
 */
export function extendHistory(
  history: ValuePoint[],
  entries: FeelingEntry[],
  today: string,
): ValuePoint[] {
  const lastDate = history.at(-1)?.date;
  const byDate = new Map<string, FeelingEntry[]>();
  for (const entry of entries) {
    if (entry.date >= today || (lastDate && entry.date <= lastDate)) continue;
    byDate.set(entry.date, [...(byDate.get(entry.date) ?? []), entry]);
  }
  let value = history.at(-1)?.value ?? START_VALUE;
  const added = [...byDate.keys()].sort().map((date) => {
    const dayEntries = byDate.get(date) ?? [];
    const change = dailyChange(date, dayEntries);
    value *= 1 + change;
    return { date, responses: dayEntries.length, value, change };
  });
  return [...history, ...added];
}

export function toTrend(change: number): Trend {
  if (change > STEADY_BAND) return "rising";
  if (change < -STEADY_BAND) return "falling";
  return "steady";
}
