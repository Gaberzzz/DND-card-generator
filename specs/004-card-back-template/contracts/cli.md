# Command Contract: Card Backs

This changes parts of the [step 3 contract](../../003-card-front-template/contracts/cli.md). Options, exit
codes, saved files and `--calibrate` stay the same.

## Success output

The last line, which said that backs are placeholders, becomes:

```text
Before you print cards for use, check that the calibration deck lines up on your printer.
```

## Problem lines

Zones now include the side. This changes the messages for fronts too.

```text
Error: cards/spells/fire-bolt.json: front text: 2.4 mm too tall. Shorten summary or tip.
Error: cards/spells/fire-bolt.json: back rules: 5.1 mm too tall. Shorten rules or scaling.
Warning: decks/my-deck.json: backArt: none given, so backs show rules instead.
```

| Problem | Message contains |
| --- | --- |
| Back text doesn't fit | Error: the card file, the side and zone, the millimetres, too wide or too tall, and the fields to shorten |
| Character missing from a card font, on either side | Error: the card file and the character, once per card |
| `backArt` left out, not found or unreadable | Warning: the deck file, `backArt`, which of the three it is, and that backs show rules |
| `backArt` too small | Warning: the deck file, `backArt`, the picture's size, and 674 × 969 px |

| Zone | Fields named, if the card has them |
| --- | --- |
| `back title bar` | `name` |
| `back rules` | `rules`, `scaling`, `components.m`, `mastery` |
| `back footer` | `id` |

Warnings about the deck come first, then those for cards in deck order. Errors are in deck order. For each
card, missing characters come first, then front zones, then back zones, from top to bottom.
