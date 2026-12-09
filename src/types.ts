export type Emotion =
  | "admiration"
  | "joy"
  | "calm"
  | "confusion"
  | "frustration"
  | "anger";

export interface CoinEntry {
  date: string;
  person: string;
  amount: number;
  reason: string;
}

export interface EmotionEntry {
  date: string;
  person: string;
  emotion: Emotion;
}

export type Trend = "rising" | "steady" | "falling";

export interface Standing {
  person: string;
  balance: number;
  trend: Trend;
  score: number;
}
