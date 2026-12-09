export interface Holding {
  person: string;
  coins: number;
}

/** One Google Forms response. No name is stored. */
export interface FeelingEntry {
  date: string; // YYYY-MM-DD
  feeling: string;
  /** 1-10 from the form. Missing means the default of 5. */
  intensity?: number;
}

export interface ValuePoint {
  date: string;
  /** Number of form responses that day. */
  responses: number;
  value: number;
  /** Fractional change from the previous point, e.g. 0.03 = +3%. */
  change: number;
}

export type Trend = "rising" | "steady" | "falling";
