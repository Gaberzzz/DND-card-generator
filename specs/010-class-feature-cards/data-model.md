# Data Model: Class Feature Cards

What people write is in [contracts/files.md](./contracts/files.md). This file covers the rules and how the
data moves through a run.

## Class feature

| Field | Shape | Rule |
| --- | --- | --- |
| `id`, `edition`, `name`, `summary`, `tip`, `rules`, `art` | As on every card | Existing rules |
| `type` | `class-feature` | Must match the folder |
| `class` | one of the twelve SRD classes, lower case | Required |
| `subclass` | text or `null` | Required. `null` means the class itself |
| `level` | whole number, 1 to 20 | Required. The level the feature comes at |
| `actionType` | action, bonus, reaction or `null` | Required. `null` with no `activationTime` prints "No action" with `uses`, or "Always on" without |
| `activationTime` | text | Optional; only when `actionType` is `null` |
| `range` | text | Optional |
| `uses` | text | Optional |
| `scaling` | text | Optional. How dice, bonuses or uses grow with level |
| `rolls` | 0 to 2 rolls of any kind a feat accepts | Required. Formulas may use `LEVEL` |

The twelve classes: barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock,
wizard.

`typeLine` isn't a field of this type, so it is refused like any unknown field. Rules between fields run even
when another field is wrong, as existing ones do.

A class feature has no links to other cards. It holds nothing about a character and changes no other card.

## Formula terms

| Term | Means | Allowed on |
| --- | --- | --- |
| `STR` … `CHA`, `PROF`, `SPELL`, `FINESSE`, whole numbers | As now | Every card type |
| `LEVEL` | The character's level in the card's `class` | Class features only |

| Formula | Label |
| --- | --- |
| `["LEVEL"]` on a Fighter card | FIGHTER LEVEL |
| `["WIS", "LEVEL"]` on a Monk card | WIS + MONK LEVEL |

`PROF` always counts on a class feature, so it never needs `proficientWeapons`. A formula of only whole numbers
prints its total with no circle, labelled "set by the feature".

## Character

One new optional field:

| Field | Shape | Rule |
| --- | --- | --- |
| `classLevels` | group of class → whole number, 1 to 20 | Optional. Only SRD classes. The numbers add up to 20 or less |

A filled deck needs `classLevels.<class>` for each class feature card whose formula has `LEVEL`, and nothing
else is newly needed. A blank deck ignores `classLevels`, but still checks it.

## Filling in

| Card | Character | Circle |
| --- | --- | --- |
| Second Wind, `1d10` + `["LEVEL"]` | `classLevels: { "fighter": 3, "rogue": 2 }` | 3 |
| Second Wind | `classLevels: { "rogue": 2 }` | Error: `character.classLevels.fighter` missing |

A filled deck never changes dice, `uses` or `scaling`.

## Descriptions

| Part | Change |
| --- | --- |
| `Front` | No new fields. `typeLine` is built from `level`, `class` and `subclass`. `text` gains "By level: …". `noRolls` is "No roll of its own". `look.typeIcon` and `look.bar` can be `class-feature` |
| `RollDisplay` | No new fields. A label can name a class level |
| `Back` | No new fields. "By level" uses the existing heading and text |
| Art label | "Class feature" |
