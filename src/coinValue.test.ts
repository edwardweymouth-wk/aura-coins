import { describe, expect, it } from "vitest";

import {
  dailyChange,
  extendHistory,
  feelingWeight,
  MAX_DAILY_MOVE,
  START_VALUE,
  toTrend,
} from "./coinValue.ts";

describe("feelingWeight", () => {
  it("is deterministic and case-insensitive", () => {
    expect(feelingWeight("2026-12-01", "Happy")).toBe(
      feelingWeight("2026-12-01", " happy "),
    );
  });

  it("stays in [-1, 1] and varies by day", () => {
    const weights = Array.from({ length: 30 }, (_, i) =>
      feelingWeight(`2026-12-${String(i + 1).padStart(2, "0")}`, "happy"),
    );
    expect(weights.every((w) => w >= -1 && w <= 1)).toBe(true);
    expect(new Set(weights).size).toBeGreaterThan(20);
  });
});

describe("dailyChange", () => {
  it("is zero with no responses and bounded otherwise", () => {
    expect(dailyChange("2026-12-01", [])).toBe(0);
    const day = "2026-12-01";
    const entries = [
      { date: day, feeling: "happy" },
      { date: day, feeling: "tired" },
    ];
    expect(Math.abs(dailyChange(day, entries))).toBeLessThanOrEqual(
      MAX_DAILY_MOVE,
    );
  });

  it("scales a response by intensity", () => {
    const day = "2026-12-01";
    const at = (intensity?: number) =>
      dailyChange(day, [{ date: day, feeling: "happy", intensity }]);
    expect(at(10)).toBeCloseTo(at(2) * 5);
    expect(at()).toBeCloseTo(at(10) / 2);
  });
});

describe("dailyChange spam resistance", () => {
  const day = "2026-12-01";
  const many = (feeling: string, n: number, intensity = 10) =>
    Array.from({ length: n }, () => ({ date: day, feeling, intensity }));
  const w = (f: string) => feelingWeight(day, f);

  it("counts repeats of one feeling as sqrt(n) votes", () => {
    const entries = [...many("happy", 100), ...many("tired", 1)];
    const expected = ((10 * w("happy") + 1 * w("tired")) / 11) * MAX_DAILY_MOVE;
    expect(dailyChange(day, entries)).toBeCloseTo(expected);
  });

  it("gives the same result for 1 or 100 copies of the only feeling", () => {
    expect(dailyChange(day, many("happy", 100))).toBeCloseTo(
      dailyChange(day, many("happy", 1)),
    );
  });

  it("limits spam to far less than its plain-mean share", () => {
    const others = ["calm", "tired", "bored", "sad"].flatMap((f) => many(f, 1));
    const spam = many("happy", 100);
    const damped = dailyChange(day, [...spam, ...others]);
    const plainShare = 100 / 104;
    const dampedShare = 10 / 14;
    expect(dampedShare).toBeLessThan(plainShare);
    const othersMean =
      others.reduce((s, e) => s + w(e.feeling), 0) / others.length;
    const expected =
      (dampedShare * w("happy") + (1 - dampedShare) * othersMean) *
      MAX_DAILY_MOVE;
    expect(damped).toBeCloseTo(expected);
  });

  it("changes weights when a salt is set and keeps them without one", () => {
    expect(feelingWeight(day, "happy", "x")).not.toBe(
      feelingWeight(day, "happy"),
    );
    expect(feelingWeight(day, "happy", "")).toBe(feelingWeight(day, "happy"));
  });
});

describe("extendHistory", () => {
  const entries = [
    { date: "2026-12-02", feeling: "calm" },
    { date: "2026-12-01", feeling: "happy" },
    { date: "2026-12-03", feeling: "tired" },
  ];

  it("adds finished days in date order and skips today", () => {
    const history = extendHistory([], entries, "2026-12-03");
    expect(history.map((p) => p.date)).toEqual(["2026-12-01", "2026-12-02"]);
    const [a, b] = history;
    expect(a?.value).toBeCloseTo(START_VALUE * (1 + (a?.change ?? 0)));
    expect(b?.value).toBeCloseTo((a?.value ?? 0) * (1 + (b?.change ?? 0)));
    expect(a?.responses).toBe(1);
  });

  it("never changes existing points and only appends newer days", () => {
    const first = extendHistory([], entries, "2026-12-02");
    const next = extendHistory(first, entries, "2026-12-04");
    expect(next.slice(0, first.length)).toEqual(first);
    expect(next.map((p) => p.date)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
  });

  it("is stable when run again", () => {
    const once = extendHistory([], entries, "2026-12-04");
    expect(extendHistory(once, entries, "2026-12-04")).toEqual(once);
  });
});

describe("toTrend", () => {
  it("uses a steady band", () => {
    expect(toTrend(0.02)).toBe("rising");
    expect(toTrend(-0.02)).toBe("falling");
    expect(toTrend(0.001)).toBe("steady");
  });
});
