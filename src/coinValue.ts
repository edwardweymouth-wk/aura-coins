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
 * Seeded by date + feeling (+ an optional secret salt), so every run gives the
 * same result and the value of a feeling changes from day to day. Without a
 * salt, anyone can read this file and predict the best feeling to spam. Set
 * the WEIGHT_SALT secret to keep the weights unpredictable.
 */
export function feelingWeight(
  date: string,
  feeling: string,
  salt = "",
): number {
  const key = `${date}|${feeling.trim().toLowerCase()}`;
  const rand = mulberry32(hash(salt ? `${salt}|${key}` : key));
  return rand() * 2 - 1;
}

export const DEFAULT_INTENSITY = 5;

/** Intensity 1-10 scales a response's weight from 0.1 to 1. */
function intensityFactor(intensity: number | undefined): number {
  const n = Math.min(10, Math.max(1, intensity ?? DEFAULT_INTENSITY));
  return n / 10;
}

/**
 * A day's coin value change, with diminishing returns for repeated feelings.
 *
 * Responses are grouped by feeling. Each group votes with its mean
 * intensity-scaled weight, and its vote counts sqrt(n) times. So 100 copies of
 * one feeling count as 10 votes, not 100, and extra copies change nothing
 * about the group's own mean. A day with one response per feeling is the plain
 * mean, as before.
 */
export function dailyChange(
  date: string,
  entries: FeelingEntry[],
  salt = "",
): number {
  const groups = new Map<string, FeelingEntry[]>();
  for (const e of entries) {
    const feeling = e.feeling.trim().toLowerCase();
    groups.set(feeling, [...(groups.get(feeling) ?? []), e]);
  }
  let total = 0;
  let votes = 0;
  for (const [feeling, group] of groups) {
    const mean =
      group.reduce((sum, e) => sum + intensityFactor(e.intensity), 0) /
      group.length;
    const count = Math.sqrt(group.length);
    total += count * mean * feelingWeight(date, feeling, salt);
    votes += count;
  }
  return votes === 0 ? 0 : (total / votes) * MAX_DAILY_MOVE;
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
  salt = "",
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
    const change = dailyChange(date, dayEntries, salt);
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
