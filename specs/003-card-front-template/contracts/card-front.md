# Card Front Contract

What prints where, for people writing cards. Field names are in the
[file guide](../../002-card-data-loader/contracts/files.md).

In a deck with `"fill": true`, circles hold the character's numbers instead of being empty. See the
[filled circles contract](../../005-filled-decks/contracts/filled-circles.md).

## Zones

Error messages put "front" before the zone name, such as `front text`.

Positions are millimetres from the card's top left corner. Every zone is 53 mm wide, from 5 to 58.

| Zone | Down | Prints | Size |
| --- | --- | --- | --- |
| `title bar` | 5–10 | `name`, on one line | 10 pt Cinzel, or down to 8 pt for a long name |
| `art` | 11–33 | Picture, or "Weapon" or "Spell" | 7 pt |
| | | "Concentration" and "Ritual" at the top left, on white | 7 pt |
| `ability banner` | 33–38 | Action type, or a spell's casting time if it has no action type, then any condition. See the [ability banner](../../011-ability-banner/contracts/banner.md) | 7 pt bold, then 7 pt |
| `type line` | 39–44 | `typeLine` on the left | 7 pt |
| `rolls` | 45–61 | Up to two rolls. The second always starts at 31.5 mm across | See below |
| `text` | 62–78 | Up to five lines of text | 7 pt |
| `footer` | 79–83 | Range, on one line | 7 pt |

The outer 3 mm is a flat `#3A2A1C` border.

## Rolls

From top to bottom, a roll has a 7 pt heading, the dice at 11 pt, and a 6 pt label. `◯` is an empty 9 mm
circle, measured to the outside of its outline.

| `kind` | Heading | Dice line | Label |
| --- | --- | --- | --- |
| `attack` | To hit | `d20 + ◯` | formula |
| `damage` with `formula` | Slashing damage | `1d8 + ◯` | formula |
| `damage` | Fire damage | `1d10` | no bonus |
| `save` | DEX save | `DC ◯` | formula |
| `heal` | Healing | `2d8 + ◯` | formula |
| `auto` | Force damage | `1d4 + 1` | always hits |

- With `count` and `countLabel`, the line reads `3 darts, 1d4 + 1 each`. The added words are 7 pt.
- With no rolls, the zone says "No roll needed".

| Formula | Label |
| --- | --- |
| `["STR", "PROF"]` | STR + PROF |
| `[8, "PROF", "SPELL"]` | 8 + PROF + SPELL |
| `["STR", -1]` | STR − 1 |
| `["FINESSE", "PROF"]` | higher STR/DEX + PROF |

## Text zone

These lines appear in this order, each on a new line. A line that doesn't apply is left out.

1. `summary`
2. For a save: "On a success: half damage." or "On a success: no effect."
3. `properties`, such as "Ammunition, two-handed."
4. `altDamage`, such as "Two hands: roll 1d10 instead."
5. "Tip: " and `tip`

## Footer

| Card | Prints |
| --- | --- |
| Weapon without a long range | Melee, 5 ft |
| Weapon with a long range and `thrown` | Thrown, 20/60 ft |
| Other weapon with a long range | Ranged, 80/320 ft |
| Spell | `range`, `area` and `duration`, such as "Self, 15 ft cone, instant" |

## Back

See the [back contract](../../004-card-back-template/contracts/card-back.md), which replaced the placeholder
back.

## Art

PNG, JPEG or WebP, at least 626 × 260 px. It fills the zone and is cropped evenly from both sides if its
shape is different.
