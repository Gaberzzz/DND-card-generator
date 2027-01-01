# Message Contract: Feats

Messages keep the existing form: `Error: <file>: <field>: <message>`. Exit codes, options and output files
don't change. `cards/feats/x.json` stands for any feat.

## New errors

| Mistake | Field | Message |
| --- | --- | --- |
| Category of "racial" | `category` | "racial" isn't accepted. Use one of origin, general, fighting style, epic boon. |
| No `prerequisite` | `prerequisite` | missing. Use text that isn't blank, or null if it has none. |
| No `actionType` | `actionType` | The magic item message |
| A longer time beside an action type | `activationTime` | The magic item message |
| Dice with a bonus and a fixed formula | `rolls[0].dice` | The magic item message |
| A named roll with no heading | `rolls[0].heading` | missing. Use text that isn't blank. |
| Unknown roll kind on a feat | `rolls[0].kind` | The existing message, with `named` added to the list |

A `named` roll on any other card type gets the existing unknown kind message, whose list doesn't include `named`.

## Changed messages

Four folders are now searched, so these list four:

| Problem | Message |
| --- | --- |
| Unknown card ID | no card has the ID "x". Looked for cards/weapons/x.json, cards/spells/x.json, cards/magic-items/x.json and cards/feats/x.json. |
| Same ID in several folders | As now, and four files say "four files" and list all four. |
| Unknown `type` | Use one of weapon, spell, magic-item, feat. |

## Fields named when text doesn't fit

| Zone | Fields on a feat |
| --- | --- |
| `front title bar` | `name` |
| `front ability banner` | `condition` and `activationTime`, those it has |
| `front type line` | `category` |
| `front rolls` | `heading` if it has a named roll, then the fields named today |
| `front text` | `summary`, and `tip` if it has one |
| `front footer` | `range` and `uses`, those it has |
| `back rules` | `rules`, and `prerequisite` if it is text |

The type line's words come from fixed lists, so it always fits.

## Warning

A feat with no usable picture gets the existing art warning, ending in: so the front shows the type icon and
"Feat" instead.
