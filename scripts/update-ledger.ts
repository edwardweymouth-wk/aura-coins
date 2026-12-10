import { getAccessToken, Sheet } from "./google-sheets.ts";
// Slack reactions -> ledger (private Google Sheet) -> holdings (sheet the site reads).
//
// Env:
//   SLACK_BOT_TOKEN, SLACK_CHANNEL_IDS (comma list), SLACK_ADMIN_USER_ID
//   SLACK_COIN_EMOJI (default aura-coin), MAX_SUPPLY (default 100), LOOKBACK_DAYS (default 7)
//   GOOGLE_SERVICE_ACCOUNT_JSON
//   LEDGER_SHEET_ID, LEDGER_TAB (default ledger)
//   HOLDINGS_SHEET_ID, HOLDINGS_TAB (default Sheet1)
import { balances, processReactions, type LedgerRow } from "./ledger.ts";
import { fetchNames, fetchReactions } from "./slack.ts";

const need = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
};

const adminId = need("SLACK_ADMIN_USER_ID");
const emoji = process.env["SLACK_COIN_EMOJI"] || "aura-coin";
const maxSupply = Number(process.env["MAX_SUPPLY"] || 100);
const lookback = Number(process.env["LOOKBACK_DAYS"] || 7);
const ledgerTab = process.env["LEDGER_TAB"] || "ledger";
const holdingsTab = process.env["HOLDINGS_TAB"] || "Sheet1";

const token = await getAccessToken(
  JSON.parse(need("GOOGLE_SERVICE_ACCOUNT_JSON")),
);
const ledgerSheet = new Sheet(token, need("LEDGER_SHEET_ID"));
const holdingsSheet = new Sheet(token, need("HOLDINGS_SHEET_ID"));

const HEADER = [
  "key",
  "seenAt",
  "channel",
  "messageTs",
  "giver",
  "receiver",
  "amount",
  "status",
  "reason",
];
const toRow = (r: LedgerRow) => [
  r.key,
  r.seenAt,
  r.channel,
  r.messageTs,
  r.giver,
  r.receiver,
  r.amount,
  r.status,
  r.reason,
];

const stored = await ledgerSheet.read(`${ledgerTab}!A:I`);
if (stored.length === 0) await ledgerSheet.append(`${ledgerTab}!A:I`, [HEADER]);
const ledger: LedgerRow[] = stored.slice(1).map((c) => ({
  key: c[0]!,
  seenAt: c[1]!,
  channel: c[2]!,
  messageTs: c[3]!,
  giver: c[4]!,
  receiver: c[5]!,
  amount: Number(c[6]),
  status: c[7] as LedgerRow["status"],
  reason: c[8] ?? "",
}));

const channels = need("SLACK_CHANNEL_IDS")
  .split(",")
  .map((c) => c.trim());
const reactions = (
  await Promise.all(channels.map((c) => fetchReactions(c, emoji, lookback)))
).flat();

const added = processReactions(
  ledger,
  reactions,
  { adminId, maxSupply },
  new Date().toISOString(),
);
await ledgerSheet.append(`${ledgerTab}!A:I`, added.map(toRow));
const all = [...ledger, ...added];
console.log(
  `ledger: ${added.filter((r) => r.status === "accepted").length} accepted, ` +
    `${added.filter((r) => r.status === "rejected").length} rejected, ${all.length} total`,
);

// Holdings are rebuilt from the full ledger, so a failed run heals on the next one.
const names = await fetchNames();
const rows = [...balances(all, adminId)]
  .filter(([, coins]) => coins > 0)
  .map(([id, coins]) => [names.get(id) ?? id, coins] as [string, number])
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
await holdingsSheet.replace(`${holdingsTab}!A2:B`, rows);
console.log(`holdings: ${rows.length} people`);
