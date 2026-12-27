# Quickstart: Print Magic Item Cards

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

Both must pass. The existing PDF tests for weapons and spells must pass with no change to what they expect.

## 2. The test deck

```bash
npm run cards -- --deck decks/magic-items.json
npm run cards -- --deck decks/magic-items.json --paper letter --size mini --out out/magic-items-mini.pdf
```

Expect exit code 0 both times, six cards on one sheet, a warning for each card with no art, and three PDFs.

## 3. Look at the cards

Open `out/magic-items.pdf`, or make pictures with
`pdftoppm -r 200 -png out/magic-items.pdf out/magic-items`. Add `-gray` for greyscale.

| Card | Look for |
| --- | --- |
| Potion of Healing | Bonus action icon, `2d4 + 2` with no circle, "One use" |
| Wand of Fireballs | "Attunement" badge, `DC 15` with no circle, "150 ft, 7 charges" |
| Staff of Fire | `DC` before an empty circle, and each spell's cost and dice in the text |
| Cloak of Protection | "Always on" with no icon, "No roll needed", empty footer |
| Bag of Holding | No badge, and all of its rules on the back |
| +1 Longsword | Two circles, "STR + PROF + 1" and "STR + 1", two-handed damage, Sap on the back |

In greyscale, check that the icon and words still tell a magic item from a weapon or spell.

## 4. A filled deck

Copy `decks/magic-items.json` to `decks/check.json`, set `"fill": true` and add:

```json
"character": {
  "modifiers": { "STR": 3, "INT": 3 },
  "proficiency": 2,
  "spellAbility": "INT",
  "proficientWeapons": ["longsword"]
}
```

| Change | Expect |
| --- | --- |
| None | +1 Longsword holds 6 and 4, Staff of Fire holds 13, Wand of Fireballs prints `DC 15` |
| `"proficientWeapons": []` | To hit holds 4, labelled "STR + 1, not proficient" |
| Only the wand and potion, and no `character` | Exit code 0 |

## 5. Mistakes

Change one thing at a time in a copy of the project. Each run must exit with code 1, print the message from the
contract and write no PDF: rarity "epic", both `charges` and `singleUse`, and `baseWeapon` "longswrd".

Delete `decks/check.json` afterwards.

## 6. Paper

The manual print tests for standard and mini cards are still **not done**, and neither is SC-006, which needs a
person new to the game. Report them as not done, and don't print cards for use until the test for their size
passes.
