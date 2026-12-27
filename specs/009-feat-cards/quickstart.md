# Quickstart: Print Feat Cards

Run these checks after implementation. What prints is in [contracts/card.md](./contracts/card.md), the file
format is in [contracts/files.md](./contracts/files.md), and messages are in
[contracts/messages.md](./contracts/messages.md).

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

Both must pass. The existing PDF tests must pass with no change to what they expect.

## 2. The test deck

```bash
npm run cards -- --deck decks/feats.json
npm run cards -- --deck decks/feats.json --paper letter --size mini --out out/feats-mini.pdf
```

Expect exit code 0 both times, six cards on one sheet, a warning for each card with no art, and three PDFs.

## 3. Look at the cards

Open `out/feats.pdf`, or make pictures with `pdftoppm -r 200 -png out/feats.pdf out/feats`. Add `-gray` for
greyscale.

| Card | Look for |
| --- | --- |
| Alert | "Initiative", `d20 +` and an empty circle, "DEX + PROF"; no prerequisite on the back |
| Magic Initiate | All of its rules on the back, including that it can be taken more than once |
| Grappler | "Level 4+, Strength or Dexterity 13+" under "Prerequisite" on the back |
| Archery | "Always on" with no icon, "Fighting style feat", "No roll of its own", empty footer |
| Boon of Fate | "Bonus or penalty", `2d4` with no circle, "just the dice", "No action", "60 ft, once, back on Initiative or a rest" |
| Boon of the Night Spirit | Bonus action icon, and a name on two lines that doesn't touch it |

In greyscale, check that the icon and words still tell a feat from the other card types.

## 4. A filled deck

Copy `decks/feats.json` to `decks/check.json`, set `"fill": true`, add `{ "id": "shortbow", "qty": 1 }`, and add:

```json
"character": {
  "modifiers": { "DEX": 2 },
  "proficiency": 2,
  "proficientWeapons": ["shortbow"]
}
```

| Change | Expect |
| --- | --- |
| None | Alert holds 4, and Shortbow's to hit holds 4, without Archery's +2 |
| Only Archery and Boon of Fate, and no `character` | Exit code 0 |

## 5. Mistakes

Change one thing at a time in a copy of the project. Each run must exit with code 1, print the message from the
contract and write no PDF: category "racial", no `prerequisite`, and a `named` roll on a weapon.

Delete `decks/check.json` afterwards.

## 6. Paper

The manual print tests for standard and mini cards are still **not done**, and neither is SC-006, which needs a
person new to the game. Report them as not done, and don't print cards for use until the test for their size
passes.
