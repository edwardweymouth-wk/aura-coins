# Aura Coins

Static site that shows who holds aura coins at Workiva and whether each
person's aura is rising, steady, or falling.

Stack: TypeScript, React, Vite, Vitest, oxlint, oxfmt, pnpm. Deploys to GitHub Pages.

## Develop

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
```

## Data

The site reads `data/coins.json` and `data/emotions.json`.
The deploy workflow refreshes them hourly from a Google Sheet.

| Tab      | Columns                              |
| -------- | ------------------------------------ |
| coins    | `date`, `person`, `amount`, `reason` |
| emotions | `date`, `person`, `emotion`          |

`emotion` is one of: admiration, joy, calm, confusion, frustration, anger.

Setup: publish each tab as CSV (File > Share > Publish to web). Set repo
variables `COINS_CSV_URL` and `EMOTIONS_CSV_URL`. Run `pnpm sync-data` with
those variables to refresh locally.

## Trend rule

`score = coin change over 7 days + 5 x mean emotion score over 7 days`.
Above 5 is rising. Below -5 is falling. Otherwise steady.
Logic: `src/standings.ts`.
