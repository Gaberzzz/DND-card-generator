# Quickstart: Print Card Fronts

Run these checks after implementation. Messages are in [contracts/cli.md](./contracts/cli.md), and the
layout is in [contracts/card-front.md](./contracts/card-front.md).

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

Both must pass, including the calibration tests from step 1 without changes.

## 2. The supplied deck

```bash
npm run cards -- --deck decks/test-cards.json
```

Expect exit code 0, a warning about art for each card, and three PDFs in `out/` with 2, 1 and 1 pages.

## 3. Look at the cards

Open `out/test-cards.pdf`, or make pictures of its pages with
`pdftoppm -r 200 -png out/test-cards.pdf out/test-cards`.

- Compare each front with its card file and the zone table.
- Every circle is empty, follows `+` or `DC`, and has a label.
- Magic Missile has no circle and says "always hits".
- Page 2 has the placeholder backs, mirrored: Longsword is at top right.
- In greyscale, nothing is lost.

## 4. Text that doesn't fit

Make each change, run the command from section 2, then undo the change. Each run must exit with code 1
and leave the PDFs from section 2 unchanged.

| Change | Expect |
| --- | --- |
| Repeat the `summary` of Fire Bolt until it is ten times as long | An error with that file, `text` and the millimetres |
| Also set Longsword's `name` to one 40-letter word | Both errors in one run |
| Put `漢` in Shortbow's `tip` | An error with that file and the character |
| Set `qty` of one card to `1000` | An error with the 900-card limit |

## 5. Options

```bash
npm run cards -- --deck decks/test-cards.json --paper letter --flip short --out out/letter.pdf
```

Expect Letter pages, and backs in mirrored rows and upside down. Set the deck's `fill` to `true` and add
a full `character`, and expect a warning and empty circles.

## 6. Art

Add `"art": "assets/art/test.png"` to a card. Try a large picture, one under 626 × 284 px, a text file
renamed to `.png`, and no file. Compare the results with the picture table in
[data-model.md](./data-model.md#picture).

## 7. Checks that need a person

- **SC-002**: show a front to someone new to the game. They should say what to roll and what goes in the
  circle within 10 seconds.
- **Step 1's print test** is still needed before real cards are printed for use.

Report either one as not done until someone does it.
