# Quickstart: Print Card Backs

Run these checks after implementation. Messages are in [contracts/cli.md](./contracts/cli.md), and the
layout is in [contracts/card-back.md](./contracts/card-back.md).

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

Both must pass, including the calibration tests without changes.

## 2. The supplied deck

```bash
npm run cards -- --deck decks/test-cards.json
```

Expect exit code 0, a warning about art for each card, no mention of placeholders, and three PDFs in `out/`.

## 3. Look at the cards

Open `out/test-cards.pdf`, or make pictures of its pages with
`pdftoppm -r 200 -png out/test-cards.pdf out/test-cards`.

- Compare each back with its card file and the contract's tables.
- Page 2 is mirrored: Longsword is at top right.
- Longsword and Shortbow show their mastery under "Only if you have Weapon Mastery".
- All four spells show "At higher levels" and "Components: verbal, somatic".
- Fronts look the same as before this step.
- In greyscale, nothing is lost.

## 4. Text that doesn't fit

Make each change, run the command from section 2, then undo the change. Each run must exit with code 1
and leave the PDFs from section 2 unchanged.

| Change | Expect |
| --- | --- |
| Repeat the `rules` of Fire Bolt until it is ten times as long | An error with that file, `back rules` and the millimetres |
| Also repeat Longsword's `summary` until it is ten times as long | Both errors in one run, one for each side |
| Put `漢` in Shortbow's `rules` | An error with that file and the character |

## 5. Picture backs

Work on a copy of the deck with `"back": "art"`, and compare each run with the table in
[data-model.md](./data-model.md#back-picture).

1. Leave out `backArt`.
2. Set it to a path with no file, then to a text file renamed to `.png`.
3. Set it to a picture under 674 × 969 px, then to a larger one that is much wider than it is tall. It must
   not be stretched.
4. With the larger picture, add `--flip short`. The picture must be upside down on the page.
5. Set `back` to `rules`. Rules backs must print, with no warning about `backArt`.

## 6. Checks that need a person

- **SC-002**: give someone new to the game a spell's back. They should say what changes at higher levels
  within 15 seconds.
- **SC-004**: look at a greyscale print or copy of the backs.
- **Step 1's print test** is still needed before real cards are printed for use.

Report each one as not done until someone does it.
