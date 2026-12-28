# Quickstart: Print Class Feature Cards

Run these checks after implementation. What prints is in [contracts/card.md](./contracts/card.md), the file
format is in [contracts/files.md](./contracts/files.md), and messages are in
[contracts/messages.md](./contracts/messages.md).

## Setup

You need Node.js 22.18 or later.

```bash
npm ci
```

```bash
npx playwright install chromium
```

Skip the second command in the Claude Code cloud container, which already has a browser.

## 1. Automated checks

```bash
npm run typecheck
```

```bash
npm test
```

Both must pass. The existing PDF tests must pass with no change to what they expect.

## 2. The test deck

```bash
npm run cards -- --deck decks/class-features.json
```

```bash
npm run cards -- --deck decks/class-features.json --paper letter --size mini --out out/class-features-mini.pdf
```

Expect exit code 0 both times, six cards on one sheet, a warning for each card with no art, and three PDFs.

## 3. Look at the cards

Open `out/class-features.pdf`, or make pictures with `pdftoppm -r 200 -png out/class-features.pdf out/cf`. Add
`-gray` for greyscale.

| Card | Look for |
| --- | --- |
| Rage | "Level 1 Barbarian", bonus action icon, "No roll of its own", a By level line for damage and uses, uses in the footer |
| Sneak Attack | "No action", "Extra damage", `1d6` with no circle, "just the dice", "By level: +1d6 at every odd Rogue level …", "Once per turn" |
| Second Wind | "Healing", `1d10 +` and an empty circle, "FIGHTER LEVEL" |
| Bardic Inspiration | "Inspiration die", `1d6`, By level line with d8, d10 and d12, footer starting "60 ft" |
| Uncanny Dodge | "Level 5 Rogue", reaction icon |
| Improved Critical | "Level 3 Fighter, Champion", "Always on" with no icon, empty footer |

On the backs, check the full rules and the "By level" part where a card has one. In greyscale, check that the
icon and words still tell a class feature from the other card types.

## 4. A filled deck

Copy `decks/class-features.json` to `decks/check.json`, set `"fill": true`, and add:

```json
"character": {
  "classLevels": { "fighter": 3, "rogue": 2 }
}
```

| Change | Expect |
| --- | --- |
| None | Second Wind holds 3; Sneak Attack still prints `1d6` and the same By level line |
| `classLevels` set to `{ "rogue": 2 }` | Exit code 1: `character.classLevels.fighter: missing. A filled deck needs it for Second Wind.` |
| `classLevels` set to `{ "fighter": 15, "rogue": 8 }` | Exit code 1: `character.classLevels: adds up to 23, but a character has at most 20 levels.` |
| Only Rage, Uncanny Dodge and Improved Critical, and no `character` | Exit code 0 |

## 5. Mistakes

Change one thing at a time in a copy of the project. Each run must exit with code 1, print the message from the
contract and write no PDF: class "artificer", no `subclass`, level 21, and `LEVEL` in a weapon's formula.

Delete `decks/check.json` afterwards.

## 6. Paper

The manual print tests for standard and mini cards are still **not done**, and neither is SC-006, which needs a
person new to the game. Report them as not done, and don't print cards for use until the test for their size
passes.
