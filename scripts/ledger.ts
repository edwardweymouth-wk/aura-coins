// Pure coin rules. No network. See scripts/ledger.test.ts.
//
// - The admin is the treasury. The admin never holds coins.
// - Each admin reaction mints 1 coin to the message author, up to maxSupply.
// - Anyone else gives 1 coin per reaction, and only if their balance is 1 or more.
// - Rejected reactions are recorded too, so they are never re-checked later.

export interface Reaction {
  channel: string;
  messageTs: string;
  /** Slack user id of the message author. Empty for bots and system posts. */
  author: string;
  /** Slack user id of the person who reacted. */
  reactor: string;
}

export interface LedgerRow {
  key: string;
  seenAt: string;
  channel: string;
  messageTs: string;
  giver: string;
  receiver: string;
  amount: number;
  status: "accepted" | "rejected";
  reason: string;
}

export interface Rules {
  adminId: string;
  maxSupply: number;
}

export const reactionKey = (r: Reaction) =>
  `${r.channel}:${r.messageTs}:${r.reactor}`;

/** Coins held per person. The admin is never listed. */
export function balances(
  ledger: LedgerRow[],
  adminId: string,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const row of ledger) {
    if (row.status !== "accepted") continue;
    out.set(row.receiver, (out.get(row.receiver) ?? 0) + row.amount);
    if (row.giver !== adminId) {
      out.set(row.giver, (out.get(row.giver) ?? 0) - row.amount);
    }
  }
  out.delete(adminId);
  return out;
}

export function minted(ledger: LedgerRow[], adminId: string): number {
  return ledger
    .filter((r) => r.status === "accepted" && r.giver === adminId)
    .reduce((sum, r) => sum + r.amount, 0);
}

/** Returns new ledger rows for reactions not yet in the ledger. */
export function processReactions(
  ledger: LedgerRow[],
  reactions: Reaction[],
  rules: Rules,
  seenAt: string,
): LedgerRow[] {
  const known = new Set(ledger.map((r) => r.key));
  const fresh = reactions
    .filter((r) => !known.has(reactionKey(r)))
    .sort(
      (a, b) =>
        a.messageTs.localeCompare(b.messageTs) ||
        a.reactor.localeCompare(b.reactor),
    );

  const held = balances(ledger, rules.adminId);
  let supply = minted(ledger, rules.adminId);
  const added: LedgerRow[] = [];

  for (const r of fresh) {
    const base = {
      key: reactionKey(r),
      seenAt,
      channel: r.channel,
      messageTs: r.messageTs,
      giver: r.reactor,
      receiver: r.author,
      amount: 1,
    };
    const reject = (reason: string) =>
      added.push({ ...base, status: "rejected", reason });

    if (!r.author) reject("message has no human author");
    else if (r.author === r.reactor) reject("cannot give to yourself");
    else if (r.author === rules.adminId) reject("treasury cannot hold coins");
    else if (r.reactor === rules.adminId) {
      if (supply >= rules.maxSupply) reject("supply exhausted");
      else {
        supply += 1;
        held.set(r.author, (held.get(r.author) ?? 0) + 1);
        added.push({ ...base, status: "accepted", reason: "mint" });
      }
    } else if ((held.get(r.reactor) ?? 0) < 1) reject("giver has no coins");
    else {
      held.set(r.reactor, (held.get(r.reactor) ?? 0) - 1);
      held.set(r.author, (held.get(r.author) ?? 0) + 1);
      added.push({ ...base, status: "accepted", reason: "transfer" });
    }
  }
  return added;
}
