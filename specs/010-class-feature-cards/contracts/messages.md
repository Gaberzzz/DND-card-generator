# Message Contract: Class Features

Messages keep the existing form: `Error: <file>: <field>: <message>`. Exit codes, options and output files
don't change. `cards/class-features/x.json` stands for any class feature and `decks/x.json` for any deck.

## New errors

| Mistake | Field | Message |
| --- | --- | --- |
| Class of "artificer" | `class` | "artificer" isn't accepted. Use one of barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard. |
| No `subclass` | `subclass` | missing. Use text that isn't blank, or null if it belongs to the class itself. |
| Level of 21 | `level` | 21 isn't accepted. Use a whole number from 1 to 20. |
| No `actionType` | `actionType` | The magic item message |
| A longer time beside an action type | `activationTime` | The magic item message |
| Dice with a bonus and a fixed formula | `rolls[0].dice` | The magic item message |
| `LEVEL` on a weapon, spell, magic item or feat | `rolls[0].formula[1]` | "LEVEL" can only be used on a class feature. |
| Class levels in a deck that add up to 23 | `character.classLevels` | adds up to 23, but a character has at most 20 levels. |
| A class level of 0 | `character.classLevels.fighter` | 0 isn't accepted. Use a whole number from 1 to 20. |
| An unknown class in `classLevels` | `character.classLevels.artificer` | isn't part of the format. |
| A filled deck with Second Wind and no Fighter level | `character.classLevels.fighter` | missing. A filled deck needs it for Second Wind. |

The last three use the existing messages for a wrong number, an unknown field and a missing character value.
The level checks in `classLevels` run in blank decks too.

## Changed messages

Five folders are now searched, so these list five:

| Problem | Message |
| --- | --- |
| Unknown card ID | no card has the ID "x". Looked for cards/weapons/x.json, cards/spells/x.json, cards/magic-items/x.json, cards/feats/x.json and cards/class-features/x.json. |
| Same ID in several folders | As now, and five files say "five files" and list all five. |
| Unknown `type` | Use one of weapon, spell, magic-item, feat, class-feature. |
| Unknown formula term, on a class feature | The existing message, with `LEVEL` added to the list |

On any other card type, the list of formula terms doesn't change.

## Fields named when text doesn't fit

| Zone | Fields on a class feature |
| --- | --- |
| `front title bar` | `name` |
| `front ability banner` | `condition` and `activationTime`, those it has |
| `front type line` | `subclass`, or `class` if it is `null` |
| `front rolls` | `heading` if it has a named roll, then the fields named today |
| `front text` | `summary`, `scaling` and `tip`, those it has |
| `front footer` | `range` and `uses`, those it has |
| `back rules` | `rules`, and `scaling` if it has one |

## Warning

A class feature with no usable picture gets the existing art warning, ending in: so the front shows the type
icon and "Class feature" instead.
