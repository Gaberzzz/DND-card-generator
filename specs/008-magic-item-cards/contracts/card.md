# Card Contract: Magic Items

What prints where. Zone positions, sizes and everything not listed here follow the
[front contract](../../003-card-front-template/contracts/card-front.md) and the
[back contract](../../004-card-back-template/contracts/card-back.md).

## Front

| Zone | Prints |
| --- | --- |
| `title bar` | `name` |
| action, at the right of the type line | "Action", "Bonus action" or "Reaction" with its icon, or `activationTime` with no icon, or "Always on" with no icon if `actionType` is `null` and there is no `activationTime` |
| `art` | Picture, or the magic item icon with "Magic item"; an "Attunement" badge unless `attunement` is `false` |
| `type line` | Magic item icon, then category and rarity, such as "Wondrous item, very rare" |
| `rolls` | Up to two rolls, or "No roll needed" |
| `text` | `summary`, save result, base weapon's properties, base weapon's two-handed damage, `tip` |
| `footer` | See below |

The title bar is `#1F2A44` with white text, front and back.

### Fixed numbers

| `kind` | Dice line | Label |
| --- | --- | --- |
| `save` with `[15]` | `DC 15` | set by the item |
| `attack` with `[7]` | `d20 + 7` | set by the item |
| `heal`, `2d4` with `[2]` | `2d4 + 2` | set by the item |

A formula with any named term keeps its circle and label.

### Footer

Range, duration, then uses, separated by commas. Parts the item doesn't have are left out.

| Card | Prints |
| --- | --- |
| Wand of Fireballs | 150 ft, 7 charges |
| Staff of Fire | 10 charges |
| Potion of Healing | One use |
| +1 Longsword | Melee, 5 ft |
| Cloak of Protection | nothing |

One charge prints as "1 charge". Only the footer's first word starts with a capital.

## Rules back

Parts print in this order, and any that doesn't apply is left out.

| Part | Heading, in bold | Text |
| --- | --- | --- |
| Rules | none | `rules` |
| Attunement | Needs attunement | "By a spellcaster." or, for `true`, "Any character can attune to it." |
| Charges | "7 charges" | `regain`, or "They don't come back." |
| Mastery of the base weapon | Only if you have Weapon Mastery | Such as "Sap: On a hit, …" |

Picture backs are the same as for any other card.
