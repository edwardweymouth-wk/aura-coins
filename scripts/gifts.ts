// Turns the hand-kept "gifts" sheet into holdings, using the rules in ledger.ts.
// One row per gift, oldest first: date, giver, receiver, note.
import { balances, processReactions } from "./ledger.ts";

export interface Rules {
  /** Name of the treasury person, as written in the sheet. */
  adminName: string;
  maxSupply: number;
}

const norm = (name: string) => name.trim().toLowerCase();

export function resolveGifts(rows: string[][], rules: Rules) {
  const display = new Map<string, string>();
  const reactions = rows.flatMap(([, giver = "", receiver = ""], i) => {
    if (!giver.trim() || !receiver.trim()) return [];
    for (const name of [giver, receiver]) {
      if (!display.has(norm(name))) display.set(norm(name), name.trim());
    }
    return [
      {
        channel: "sheet",
        // Sheet row number (header is row 1), padded so rows sort in sheet order.
        messageTs: String(i + 2).padStart(6, "0"),
        author: norm(receiver),
        reactor: norm(giver),
      },
    ];
  });

  const added = processReactions(
    [],
    reactions,
    { adminId: norm(rules.adminName), maxSupply: rules.maxSupply },
    "",
  );

  const holdings = [...balances(added, norm(rules.adminName))]
    .map(([id, coins]) => ({ person: display.get(id) ?? id, coins }))
    .sort((a, b) => b.coins - a.coins || a.person.localeCompare(b.person));

  const rejected = added
    .filter((r) => r.status === "rejected")
    .map((r) => ({ row: Number(r.messageTs), reason: r.reason }));

  return { holdings, rejected };
}
