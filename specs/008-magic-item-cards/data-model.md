# Data Model: Magic Item Cards

What people write is in [contracts/files.md](./contracts/files.md). This file covers the rules and how the
data moves through a run.

## Magic item

| Field | Shape | Rule |
| --- | --- | --- |
| `id`, `edition`, `name`, `summary`, `tip`, `rules`, `rolls`, `art` | As on every card | Existing rules |
| `type` | `magic-item` | Must match the folder |
| `category` | armor, potion, ring, rod, scroll, staff, wand, weapon, wondrous item | Required |
| `rarity` | common, uncommon, rare, very rare, legendary, artifact | Required |
| `attunement` | `true`, `false` or text | Required |
| `actionType` | action, bonus, reaction or `null` | Required. `null` with no `activationTime` means always on |
| `activationTime` | text | Optional; only when `actionType` is `null` |
| `baseWeapon` | weapon card ID | Required when `category` is `weapon`, unless `ammunition` is `true`; otherwise not allowed |
| `ammunition` | `true` or `false` | Optional; `true` only when `category` is `weapon`, and not with `baseWeapon` |
| `range` | text | Optional; not allowed with `baseWeapon` |
| `duration` | text | Optional |
| `charges` | `max` (whole number, 1 or more) and `regain` (text or `null`) | Optional; not with `singleUse` |
| `singleUse` | `true` or `false` | Optional; `false` is the same as leaving it out |

`typeLine` isn't a field of this type, so it is refused like any unknown field.

Rules between fields run even when another field is wrong, as existing ones do, so that one mistake doesn't
hide another.

## Relationships

- A magic weapon has one base weapon, and many magic weapons can share one.
- The base weapon's card must exist, be valid, and have the deck's edition. It doesn't have to be in the deck.
- After loading, the magic item carries its base weapon's card as `base`. `base` is never read from the file.
- Drawing a magic item that has a `baseWeapon` but no `base` is a bug in the tool and throws.

## Proficiency

| Card | Weapon that decides `PROF` |
| --- | --- |
| Weapon | Its own ID |
| Magic item with a `baseWeapon` | That ID |
| Any other card | None; `PROF` always counts |

A filled deck needs `proficientWeapons` only if a card in the first two rows uses `PROF`. That list still
holds weapon card IDs only, so a magic item's own ID in it is an error.

## Fixed numbers

A roll on a magic item is fixed when it has a formula and every term is a whole number. Its total prints in
the dice text, there is no circle, and the label is "set by the item". Blank and filled decks print the same.

| Kind | `dice` | `formula` | Prints |
| --- | --- | --- | --- |
| `save` | | `[15]` | `DC 15` |
| `attack` | | `[7]` | `d20 + 7` |
| `heal` | `2d4` | `[2]` | `2d4 + 2` |
| `damage` | `1d6` | `[-1]` | `1d6 − 1` |

A total of zero prints as `+ 0`, as in a filled circle.

On a magic item, dice that already hold a bonus, such as `2d4 + 2`, are refused in a roll with a fixed formula.
Otherwise `2d4 + 2` with `[2]` would print as `2d4 + 2 + 2`. Dice with a bonus are still fine with no formula, or
with one that has a named term.

## Descriptions

| Part | Change |
| --- | --- |
| `Front` | No new fields. `look.typeIcon` and `look.bar` can be `magic-item`, and `badges` can hold "Attunement" |
| `RollDisplay` | No new fields. A fixed number is part of `dice`, with `circle: false` |
| `Back` | No new fields. New parts use the existing heading and text |
| Art label | "Magic item", which can't be made by capitalising the type name |
