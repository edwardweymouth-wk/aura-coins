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

/** Mean feeling weight of one day's responses, scaled to a coin value change. */
export function dailyChange(date: string, feelings: string[]): number {
  if (feelings.length === 0) return 0;
  const mean =
    feelings.reduce((sum, f) => sum + feelingWeight(date, f), 0) /
    feelings.length;
  return mean * MAX_DAILY_MOVE;
}

/** Coin value history: one point per day that has at least one response. */
export function buildHistory(entries: FeelingEntry[]): ValuePoint[] {
  const byDate = new Map<string, string[]>();
  for (const { date, feeling } of entries) {
    byDate.set(date, [...(byDate.get(date) ?? []), feeling]);
  }
  let value = START_VALUE;
  return [...byDate.keys()].sort().map((date) => {
    const change = dailyChange(date, byDate.get(date) ?? []);
    value *= 1 + change;
    return { date, value, change };
  });
}

export function toTrend(change: number): Trend {
  if (change > STEADY_BAND) return "rising";
  if (change < -STEADY_BAND) return "falling";
  return "steady";
}
