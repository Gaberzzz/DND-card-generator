# Data Model: Feat Cards

What people write is in [contracts/files.md](./contracts/files.md). This file covers the rules and how the
data moves through a run.

## Feat

| Field | Shape | Rule |
| --- | --- | --- |
| `id`, `edition`, `name`, `summary`, `tip`, `rules`, `art` | As on every card | Existing rules |
| `type` | `feat` | Must match the folder |
| `category` | origin, general, fighting style, epic boon | Required |
| `prerequisite` | text or `null` | Required. `null` means none |
| `actionType` | action, bonus, reaction or `null` | Required. `null` with no `activationTime` prints "No action" with `uses`, or "Always on" without |
| `activationTime` | text | Optional; only when `actionType` is `null` |
| `range` | text | Optional |
| `uses` | text | Optional |
| `rolls` | 0 to 2 rolls of any kind below | Required |

`typeLine` isn't a field of this type, so it is refused like any unknown field. Rules between fields run even
when another field is wrong, as existing ones do.

A feat has no links to other cards. It holds nothing about a character and changes no other card.

## Named roll

| Field | Shape | Rule |
| --- | --- | --- |
| `kind` | `named` | Feats only |
| `heading` | text | Required |
| `dice` | dice, such as `1d20` or `2d4` | Required |
| `formula` | list of terms | Optional |

Feats also accept `attack`, `damage`, `save`, `heal` and `auto` with their existing fields.

| `dice` | `formula` | Prints | Label |
| --- | --- | --- | --- |
| `1d20` | `["DEX", "PROF"]` | `d20 + ◯` | DEX + PROF |
| `2d4` | left out | `2d4` | just the dice |
| `1d6` | `[2]` | `1d6 + 2` | set by the feat |

## Fixed numbers

The magic item rule covers feats too: a formula of only whole numbers prints its total with no circle, in blank
and filled decks alike. Dice that already hold a bonus are refused beside such a formula. The label is "set by
the item" on a magic item and "set by the feat" on a feat.

## Filling in

`PROF` always counts on a feat, so a feat never needs `proficientWeapons`. The other terms work as on any
card, and the loader asks only for what the deck's cards use.

## Descriptions

| Part | Change |
| --- | --- |
| `Front` | One new field: the words shown when a card has no rolls. `look.typeIcon` and `look.bar` can be `feat` |
| `RollDisplay` | No new fields |
| `Back` | No new fields. The prerequisite uses the existing heading and text |
| Art label | "Feat", from the type name |
