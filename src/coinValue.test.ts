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
