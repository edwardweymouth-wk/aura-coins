import { describe, expect, it } from "vitest";

import { buildStandings, toTrend } from "./standings.ts";

const now = new Date("2026-12-09T00:00:00Z");

describe("buildStandings", () => {
  it("sums balances and sorts by balance", () => {
    const result = buildStandings(
      [
        { date: "2026-11-01", person: "A", amount: 10, reason: "" },
        { date: "2026-11-02", person: "B", amount: 40, reason: "" },
        { date: "2026-11-03", person: "A", amount: -5, reason: "" },
      ],
      [],
      now,
    );
    expect(result.map((s) => [s.person, s.balance])).toEqual([
      ["B", 40],
      ["A", 5],
    ]);
  });

  it("marks a person rising on recent coins and good emotions", () => {
    const [s] = buildStandings(
      [{ date: "2026-12-08", person: "A", amount: 20, reason: "" }],
      [{ date: "2026-12-08", person: "A", emotion: "admiration" }],
      now,
    );
    expect(s?.trend).toBe("rising");
  });

  it("ignores entries older than 7 days for trend", () => {
    const [s] = buildStandings(
      [{ date: "2026-11-01", person: "A", amount: 100, reason: "" }],
      [],
      now,
    );
    expect(s?.trend).toBe("steady");
  });
});

describe("toTrend", () => {
  it("uses +/-5 thresholds", () => {
    expect(toTrend(6)).toBe("rising");
    expect(toTrend(-6)).toBe("falling");
    expect(toTrend(5)).toBe("steady");
  });
});
