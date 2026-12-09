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

Setup: publish each sheet as CSV (File > Share > Publish to web). Set repo
variables `HOLDINGS_CSV_URL` and `FEELINGS_CSV_URL`. Run `pnpm sync-data` with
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
6. A person's worth is `coins x value`.

## History

`data/history.json` stores one point per finished day: `date`, `responses`,
`change`, `value`. The sync adds new finished days and commits them. It never
changes an earlier day, so the history stays fixed even if you tune the
algorithm or edit the sheet. Today's responses count after the day ends at local midnight. The zone is
`America/Chicago`. Set the `SITE_TIMEZONE` variable to change it. Set the form's
sheet to the same zone (File > Settings).
Raw feelings are never saved in the repo.
