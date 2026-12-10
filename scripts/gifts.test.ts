import { describe, expect, it } from "vitest";

import { resolveGifts } from "./gifts.ts";

const rules = { adminName: "Ed", maxSupply: 3 };
const gift = (giver: string, receiver: string) => [
  "2026-12-10",
  giver,
  receiver,
  "",
];

describe("resolveGifts", () => {
  it("mints from the admin and moves coins between people", () => {
    const { holdings, rejected } = resolveGifts(
      [gift("Ed", "Ann"), gift("ann", "Bob"), gift("Bob", "Cat")],
      rules,
    );
    expect(holdings).toEqual([
      { person: "Cat", coins: 1 },
      { person: "Ann", coins: 0 },
      { person: "Bob", coins: 0 },
    ]);
    expect(rejected).toEqual([]);
  });

  it("rejects gifts from people with no coins, with the sheet row number", () => {
    const { holdings, rejected } = resolveGifts(
      [gift("Ed", "Ann"), gift("Bob", "Cat")],
      rules,
    );
    expect(holdings).toEqual([{ person: "Ann", coins: 1 }]);
    expect(rejected).toEqual([{ row: 3, reason: "giver has no coins" }]);
  });

  it("never lists the admin and stops at max supply", () => {
    const { holdings, rejected } = resolveGifts(
      [
        gift("Ed", "Ann"),
        gift("Ed", "Ann"),
        gift("Ed", "Ann"),
        gift("Ed", "Ann"),
        gift("Ann", "ed"),
      ],
      rules,
    );
    expect(holdings).toEqual([{ person: "Ann", coins: 3 }]);
    expect(rejected.map((r) => r.reason)).toEqual([
      "supply exhausted",
      "treasury cannot hold coins",
    ]);
  });

  it("skips blank rows", () => {
    expect(
      resolveGifts([["", "", "", ""], gift("Ed", "")], rules).holdings,
    ).toEqual([]);
  });
});
