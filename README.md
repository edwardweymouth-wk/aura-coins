# Aura Coins

Static site for one made-up coin. People at Workiva hold coins. The coin's
value moves each day based on how people say they feel.

Stack: TypeScript, React, Vite, Vitest, oxlint, oxfmt, pnpm. Deploys to GitHub Pages.

## Develop

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
```

## Data

Two Google Sheets feed the site. The deploy workflow refreshes them hourly into
`data/holdings.json` and `data/history.json`.

| Sheet                             | Columns                              |
| --------------------------------- | ------------------------------------ |
| Holdings (kept by hand)           | `person`, `coins`                    |
| Feelings (Google Forms responses) | timestamp, feeling, intensity (1-10) |

The form stores no name. Use a dropdown or short text for the feeling.

Setup: share each sheet as Viewer for anyone with the link. Set repo
variables `GIFTS_CSV_URL` and `FEELINGS_CSV_URL` (the `export?format=csv` links). Run `pnpm sync-data` with
those variables to refresh locally.

## Value algorithm

Code: `src/coinValue.ts`. The coin starts at 100.

1. For each day, every feeling gets a weight in [-1, 1]. A seeded random
   generator makes it. The seed is the date plus the feeling. The same feeling
   gets a different weight each day. Every visitor sees the same result.
2. Each response's weight is scaled by intensity / 10. A missing intensity counts as 5.
3. The day's change is the mean scaled weight of that day's responses times 10%.
4. The value compounds: `value = value x (1 + change)`.
5. Days with no responses leave the value unchanged.
6. A person's Aura is `coins x value`. Coins have no real-world value. They trade only for Aura.

## History

`data/history.json` stores one point per finished day: `date`, `responses`,
`change`, `value`. The sync adds new finished days and commits them. It never
changes an earlier day, so the history stays fixed even if you tune the
algorithm or edit the sheet. Today's responses count after the day ends at local midnight. The zone is
`America/Chicago`. Set the `SITE_TIMEZONE` variable to change it. Set the form's
sheet to the same zone (File > Settings).
Raw feelings are never saved in the repo.

## Coin rules

One rule set (`scripts/ledger.ts`) serves two ways to record gifts. Use one at a time.

- The treasury person never holds coins.
- Each gift from the treasury mints 1 coin, up to `MAX_SUPPLY` (default 100) in total.
- Everyone else gives 1 coin per gift, and only with a balance of 1 or more.
- No gifts to yourself. A gift that breaks a rule is ignored and logged.

### A. By hand (gifts sheet)

One row per gift, oldest first. Columns: `date`, `giver`, `receiver`, `note`
(a Slack message link works well). Never edit or delete old rows, because order
matters. Names match without regard to case. Set repo variables `GIFTS_CSV_URL`
(the `export?format=csv` link of the tab) and `ADMIN_NAME`. The sync log names
ignored rows.

### B. From Slack reactions

A reaction with `:aura-coin:` gives the message author 1 coin.
`scripts/update-ledger.ts` runs in the deploy workflow when `SLACK_BOT_TOKEN` is set.
It records every reaction once in a private ledger sheet and rewrites `A2:B` of
the holdings tab. Slack gives no reaction time, so the ledger time is when the
job first saw it. Removing a reaction later does not take the coin back. Only
top-level messages from the last 7 days are read.

Needs secrets `SLACK_BOT_TOKEN`, `GOOGLE_SERVICE_ACCOUNT_JSON`. Variables:
`SLACK_CHANNEL_IDS`, `SLACK_ADMIN_USER_ID`, `LEDGER_SHEET_ID`, `HOLDINGS_SHEET_ID`,
and optionally `HOLDINGS_TAB` (default `Sheet1`). Then unset `GIFTS_CSV_URL` so
the site reads the holdings sheet that the job writes (`HOLDINGS_CSV_URL`).
