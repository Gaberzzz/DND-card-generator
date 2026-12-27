# Message Contract: Magic Items

Messages keep the existing form: `Error: <file>: <field>: <message>`. Exit codes, options and output files
don't change. `cards/magic-items/x.json` stands for any magic item.

## New errors

| Mistake | Field | Message |
| --- | --- | --- |
| Rarity of "epic" | `rarity` | "epic" isn't accepted. Use one of common, uncommon, rare, very rare, legendary, artifact. |
| No attunement field | `attunement` | missing. Use true, false or who can attune, such as "a spellcaster". |
| Both kinds of activation | `activationTime` | can't be used with actionType. Keep one. |
| Charges and single use | `singleUse` | can't be true with charges. Keep one. |
| A weapon with no `baseWeapon` | `baseWeapon` | missing. Use a weapon card's ID, or null for magic ammunition. |
| `baseWeapon` on another category | `baseWeapon` | only an item of category weapon can have one. |
| `range` beside a base weapon | `range` | comes from the base weapon. Remove it. |
| Base weapon with no card | `baseWeapon` | no weapon has the ID "longswrd". Looked for cards/weapons/longswrd.json. |

A mistake inside the base weapon's card is reported once, against that card's own file. A base weapon of the
wrong edition gets the existing edition error, also against its own file.

## Changed messages

Three folders are now searched, so these list three:

| Problem | Message |
| --- | --- |
| Unknown card ID | no card has the ID "x". Looked for cards/weapons/x.json, cards/spells/x.json and cards/magic-items/x.json. |
| Same ID in several folders | "x" has two files, cards/weapons/x.json and cards/magic-items/x.json. Keep one. Three files say "three files" and list all three. |
| Unknown `type` | Use one of weapon, spell, magic-item. |

## Fields named when text doesn't fit

| Zone | Fields on a magic item |
| --- | --- |
| `front title bar` | `name`, and `activationTime` if it has one |
| `front text` | `summary`, and `tip` if it has one |
| `front footer` | `range` and `duration`, those it has |
| `back rules` | `rules`, then `attunement` if it is text, and `charges.regain` if it is text |

Other zones name the same fields as for other cards. The type line always fits, because its words come from
two fixed lists.

## Warning

A magic item with no usable picture gets the existing art warning, ending in: so the front shows the type icon
and "Magic item" instead.
