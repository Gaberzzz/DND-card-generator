# Quickstart: Check Card Data

Run these checks after implementation. Messages are in [contracts/cli.md](./contracts/cli.md), and
fields are in [contracts/files.md](./contracts/files.md).

## Setup

You need Node.js 22.18 or later.

```bash
npm ci
npx playwright install chromium
```

The second command is only for the calibration tests. Skip it in the Claude Code cloud container.

## 1. Automated checks

```bash
npm run typecheck
npm test
```

Both must pass, including every test from step 1.

## 2. The supplied deck

```bash
npm run cards -- --deck decks/test-cards.json
```

Expect exit code 0, six cards in order, "6 cards on 1 sheet", and a type icon warning for each card.
`out/` must be unchanged.

## 3. Mistakes

Make each change, run the command from section 2, then undo the change.

| Change | Expect |
| --- | --- |
| Delete `name` from `longsword.json` | An error with that file and `name` |
| Also rename `tip` to `tips` in `fire-bolt.json` | Both errors in one run |
| Change `PROF` to `PROFICIENCY` in `shortbow.json` | An error with the place in the formula and the accepted terms |
| Set the deck's `edition` to `"2014"` | One error for each of the six cards |
| Set the deck's `fill` to `true` | Errors naming the missing `character` values and the cards that need them |

Each run must exit with code 1 and show no card list.

## 4. A new card

1. Copy `cards/weapons/longsword.json` to `cards/weapons/battleaxe.json`. Change its `id`, `name` and
   text.
2. Add `{ "id": "battleaxe", "qty": 4 }` to the deck and run the command from section 2.
3. Expect seven names, "10 cards on 2 sheets", and no code change. Undo both changes afterwards.

## 5. Calibration deck

`npm run cards -- --calibrate` must still make its three PDFs as before.

## 6. Reading check

Compare the text and values of the six card files with SRD 5.2.1. A test can compare them with the
product spec, but only a person can judge whether the summaries are right.
