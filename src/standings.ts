import type {
  CoinEntry,
  Emotion,
  EmotionEntry,
  Standing,
  Trend,
} from "./types.ts";

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 7;

export const EMOTION_SCORE: Record<Emotion, number> = {
  admiration: 2,
  joy: 1,
  calm: 0,
  confusion: -1,
  frustration: -1,
  anger: -2,
};

const ts = (date: string) => Date.parse(`${date}T00:00:00Z`);

/**
 * Trend score = coin change in the last 7 days + 5 x mean emotion score of the
 * last 7 days. Above +5 is rising, below -5 is falling, otherwise steady.
 */
export function trendScore(
  person: string,
  coins: CoinEntry[],
  emotions: EmotionEntry[],
  now: Date,
): number {
  const from = now.getTime() - WINDOW_DAYS * DAY_MS;
  const recent = (date: string) => ts(date) > from && ts(date) <= now.getTime();

  const delta = coins
    .filter((c) => c.person === person && recent(c.date))
    .reduce((sum, c) => sum + c.amount, 0);

  const moods = emotions.filter((e) => e.person === person && recent(e.date));
  const mood = moods.length
    ? moods.reduce((sum, e) => sum + EMOTION_SCORE[e.emotion], 0) / moods.length
    : 0;

  return delta + 5 * mood;
}

export function toTrend(score: number): Trend {
  if (score > 5) return "rising";
  if (score < -5) return "falling";
  return "steady";
}

export function buildStandings(
  coins: CoinEntry[],
  emotions: EmotionEntry[],
  now: Date = new Date(),
): Standing[] {
  const people = new Set([...coins, ...emotions].map((e) => e.person));
  return [...people]
    .map((person) => {
      const score = trendScore(person, coins, emotions, now);
      return {
        person,
        balance: coins
          .filter((c) => c.person === person)
          .reduce((sum, c) => sum + c.amount, 0),
        trend: toTrend(score),
        score,
      };
    })
    .sort((a, b) => b.balance - a.balance);
}
