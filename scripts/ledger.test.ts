import { describe, expect, it } from "vitest";

import {
  balances,
  minted,
  processReactions,
  type LedgerRow,
  type Reaction,
} from "./ledger.ts";

const rules = { adminId: "ADMIN", maxSupply: 3 };
const react = (
  messageTs: string,
  author: string,
  reactor: string,
): Reaction => ({
  channel: "C1",
  messageTs,
  author,
  reactor,
});
const run = (ledger: LedgerRow[], reactions: Reaction[]) => {
  const added = processReactions(ledger, reactions, rules, "t");
  return { added, all: [...ledger, ...added] };
};

describe("processReactions", () => {
  it("mints from the admin to the message author", () => {
    const { added, all } = run([], [react("1", "ann", "ADMIN")]);
    expect(added[0]).toMatchObject({ status: "accepted", reason: "mint" });
    expect(balances(all, "ADMIN").get("ann")).toBe(1);
    expect(minted(all, "ADMIN")).toBe(1);
  });

  it("stops minting at max supply", () => {
    const reactions = ["1", "2", "3", "4"].map((ts) =>
      react(ts, "ann", "ADMIN"),
    );
    const { added, all } = run([], reactions);
    expect(added.map((r) => r.status)).toEqual([
      "accepted",
      "accepted",
      "accepted",
      "rejected",
    ]);
    expect(added[3]?.reason).toBe("supply exhausted");
    expect(minted(all, "ADMIN")).toBe(3);
  });

  it("never lets the admin hold coins", () => {
    const { added, all } = run([], [react("1", "ADMIN", "ann")]);
    expect(added[0]?.status).toBe("rejected");
    expect(balances(all, "ADMIN").has("ADMIN")).toBe(false);
  });

  it("lets a holder give a coin and blocks a person with none", () => {
    const first = run([], [react("1", "ann", "ADMIN")]);
    const { added, all } = run(first.all, [
      react("2", "bob", "ann"), // ann has 1: accepted
      react("3", "cat", "ann"), // ann now has 0: rejected
      react("4", "cat", "bob"), // bob has 1 from ann: accepted
    ]);
    expect(added.map((r) => r.status)).toEqual([
      "accepted",
      "rejected",
      "accepted",
    ]);
    expect(added[1]?.reason).toBe("giver has no coins");
    const held = balances(all, "ADMIN");
    expect(held.get("ann")).toBe(0);
    expect(held.get("bob")).toBe(0);
    expect(held.get("cat")).toBe(1);
  });

  it("rejects self reactions and posts with no author", () => {
    const { added } = run(
      [],
      [react("1", "ann", "ann"), react("2", "", "ADMIN")],
    );
    expect(added.map((r) => r.reason)).toEqual([
      "cannot give to yourself",
      "message has no human author",
    ]);
  });

  it("is idempotent and keeps rejected rows rejected", () => {
    const reactions = [react("1", "bob", "ann"), react("2", "ann", "ADMIN")];
    const first = run([], reactions);
    expect(run(first.all, reactions).added).toEqual([]);
  });

  it("never lets total coins exceed supply", () => {
    const reactions = [
      ...["1", "2", "3", "4", "5"].map((ts) => react(ts, "ann", "ADMIN")),
      react("6", "bob", "ann"),
      react("7", "cat", "bob"),
    ];
    const { all } = run([], reactions);
    const total = [...balances(all, "ADMIN").values()].reduce(
      (a, b) => a + b,
      0,
    );
    expect(total).toBe(3);
  });
});
