# Data Model: Filled Decks from Character Stats

Card files and deck files don't change. The deck's `fill` and `character` fields, defined and checked in
step 2, are now used. The file guide is in
[specs/002-card-data-loader/contracts/files.md](../002-card-data-loader/contracts/files.md).

## Character (unchanged)

| Field | Accepts | Used for |
| --- | --- | --- |
| `modifiers.STR` … `modifiers.CHA` | whole numbers from −5 to 10 | ability terms, `FINESSE`, `SPELL` |
| `proficiency` | 2 to 6 | `PROF` |
| `spellAbility` | one of the six abilities | `SPELL` |
| `proficientWeapons` | weapon card IDs | whether `PROF` counts on a weapon |

Only the fields a deck's formulas use must be present. The loader already stops a filled deck that lacks
one, naming the field and the cards that need it.

## Total

What one formula adds up to for one character. Made by `src/resolve.ts` from a card, one roll's formula
and the character.

| Field | Contents |
| --- | --- |
| `value` | The sum of the terms, a whole number |
| `proficient` | `false` only for a weapon that isn't in `proficientWeapons` and whose formula has `PROF` |

| Term | Adds |
| --- | --- |
| An ability | That modifier |
| `FINESSE` | The higher of the STR and DEX modifiers |
| `SPELL` | The modifier of `spellAbility` |
| `PROF` | `proficiency`, or 0 when `proficient` is `false` |
| A whole number | That number |

A term whose value is missing is a programming error, not a user error, because the loader has already
checked for it.

## Roll on a front (changed)

The words for one roll, before any layout. Fields from step 3 stay; one is added and one can change.

| Field | Blank deck | Filled deck |
| --- | --- | --- |
| `circle` | as before | as before |
| `number` | left out | the total as printed text, such as `13`, `0` or `−1`; left out with no circle |
| `label` | the formula | the formula, or for a non-proficient weapon the formula without `PROF` and with ", not proficient" |

The `+` before a circle is printed when there is a circle, the roll isn't a save, and `number` is left out
or doesn't start with `−`.

## Problem (unchanged shape)

A number too wide for its circle is a problem with the card's file and the zone `front rolls`, like any
other text that doesn't fit. Its message is in [contracts/cli.md](./contracts/cli.md).
