# Command Contract: Printing a Deck

This replaces the parts of the [step 2 contract](../../002-card-data-loader/contracts/cli.md) that say a
deck run saves nothing. `--calibrate` works as before.

The [step 4 contract](../../004-card-back-template/contracts/cli.md) changes the last line of the success
output, and puts the side before each zone name.

The [step 5 contract](../../005-filled-decks/contracts/cli.md) removes the `fill: true` warning, because
filled decks now print their numbers.

```bash
npm run cards -- --deck decks/test-cards.json
```

## Options

All print options from the [step 1 contract](../../001-print-layout-calibration/contracts/cli.md) work
with `--deck`. The default for `--out` is `out/<deck file name>.pdf`, so this example saves
`out/test-cards.pdf`, `out/test-cards-fronts.pdf` and `out/test-cards-backs.pdf`.

## Exit codes

| Exit code | Meaning | Files | Standard output | Standard error |
| --- | --- | --- | --- | --- |
| 0 | PDFs saved | All three replaced | Card list and saved files | Any warnings |
| 1 | At least one error | None changed | Nothing | Any warnings, then all errors |

## Success output

The wording may change, but it contains all of this:

```text
Test cards is valid.
  1 × Longsword
  1 × Shortbow
  1 × Fire Bolt
  1 × Burning Hands
  1 × Cure Wounds
  1 × Magic Missile
6 cards on 1 sheet.
Saved:
  out/test-cards-fronts.pdf
  out/test-cards-backs.pdf
  out/test-cards.pdf
Print at 100% scale or "Actual size", never "Fit to page".
The backs are placeholders for now, so these cards aren't ready to use.
```

## New and changed problem lines

Lines keep the form `Error: <file>: <field or zone>: <message>`.

```text
Error: cards/spells/fire-bolt.json: text: 2.4 mm too tall. Shorten summary or tip.
Warning: cards/spells/fire-bolt.json: art: none given, so the front shows "Spell" instead.
```

| Problem | Message contains |
| --- | --- |
| Text doesn't fit | Error: the card file, the zone, the millimetres, whether it is too wide or too tall, and the fields to shorten |
| Character missing from a card font | Error: the card file and the character |
| More than 900 cards | Error: the deck file, the number of cards and the limit |
| `fill: true` | Warning: the deck file, `fill`, and that circles print empty for now |
| No art, art not found, or art that can't be read | Warning: the card file, which of the three it is, and the word shown instead |
| Art too small | Warning: the card file, the picture's size, and 626 × 284 px |
| Browser not installed | Error: the install command, as for `--calibrate` |

Warnings about the deck come first, then those for cards in deck order. Fit and character errors are in
deck order, and zones go from top to bottom.
