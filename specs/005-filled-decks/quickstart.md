# Quickstart: Print a Filled Deck

Run these checks after implementation. What prints is in
[contracts/filled-circles.md](./contracts/filled-circles.md), and messages are in
[contracts/cli.md](./contracts/cli.md).

## Setup

You need Node.js 22.18 or later.

```bash
npm ci
npx playwright install chromium
```

Skip the second command in the Claude Code cloud container, which already has a browser.

## 1. Automated checks

```bash
npm run typecheck
npm test
```

Both must pass, including the calibration, front and back tests without changes to what they expect.

## 2. The filled example deck

```bash
npm run cards -- --deck decks/starter-wizard.json
```

Expect exit code 0, a warning about art for each card, no warning about `fill`, and three PDFs in `out/`.

## 3. Look at the cards

Open `out/starter-wizard.pdf`, or make pictures of its pages with
`pdftoppm -r 200 -png out/starter-wizard.pdf out/starter-wizard`.

- Compare each front with the table in [research.md](./research.md#7-the-example-deck).
- Longsword shows `d20` straight before a circle holding `−1`, and the label "STR, not proficient".
- Each number is centred in its circle and is as large as the dice beside it.
- Backs are the same as in step 4.

## 4. Blank and filled side by side

```bash
npm run cards -- --deck decks/test-cards.json
```

`out/test-cards.pdf` has the same six cards with every circle empty, and looks exactly as it did before
this step. No card file was changed between the two runs.

## 5. A deck that can't be filled in

Copy `decks/starter-wizard.json` to `decks/check.json` and try each change on its own:

| Change | Expect |
| --- | --- |
| Remove `spellAbility` | Exit code 1, an error naming `character.spellAbility` and the spells that need it, no PDF |
| Remove `proficientWeapons` | Exit code 1, an error naming `character.proficientWeapons` and both weapons |
| Set `"fill": false` | Exit code 0, every circle empty |
| Add `"proficientWeapons": ["shortbow", "longsword"]` | Longsword shows `d20 + 1` and "STR + PROF" |

Delete `decks/check.json` afterwards.

## 6. Paper

The step 1 manual print test is still **not done**. Report it as not done, and don't print cards for use
until it passes.
