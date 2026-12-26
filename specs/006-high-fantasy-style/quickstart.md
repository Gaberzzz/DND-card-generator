# Quickstart: Check the High Fantasy Style

Run these checks after implementation. Colours and geometry are in [data-model.md](./data-model.md),
icon rules in [contracts/icons.md](./contracts/icons.md), and messages in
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

Both must pass. The calibration, layout, text-position and filled-number tests must pass without changes
to what they expect, apart from the art warning wording and the new description fields.

## 2. The test deck and the filled deck

```bash
npm run cards -- --deck decks/test-cards.json
```

```bash
npm run cards -- --deck decks/starter-wizard.json
```

Expect exit code 0, and a warning for each card that says the type icon is used.

## 3. Look at the cards in colour

```bash
pdftoppm -r 200 -png out/test-cards.pdf out/test-cards
```

- Every card has a dark border, parchment inside it and a thin gold rule with a small leaf at each corner.
- Longsword and Shortbow have steel title bars. Fire Bolt, Burning Hands and Magic Missile are evocation
  red, and Cure Wounds is abjuration blue, on fronts and backs.
- Each type line starts with an icon, each action has its icon, and each art zone shows a large type
  icon with its word.
- No gold line or leaf touches any text, circle or icon.
- Text, rolls and circles are where they were in step 5.

## 4. Look at the cards in black and white

```bash
pdftoppm -r 200 -gray -png out/test-cards.pdf out/test-cards-grey
```

Check that each card's type, school and action type can be told from the icons and words alone. SC-004
also needs someone new to the game to try this; until they do, report it as not done.

## 5. What must not change

```bash
npm run cards -- --calibrate
```

The calibration deck looks as before. A deck with `"back": "art"` shows its picture with no gold or
parchment over it, and blank slots on a part-filled sheet stay white.

## 6. A broken icon

Change `viewBox` in a copy of one icon file, run a deck, and expect the error in
[contracts/cli.md](./contracts/cli.md#new-error) with exit code 1 and no new PDF. Put the file back.

## 7. Not done

The step 1 two-sheet print test is still not done, so no real cards are printed for use yet.
