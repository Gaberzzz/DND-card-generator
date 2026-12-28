# Card Contract: Class Features

What prints where. Zone positions, sizes and everything not listed here follow the
[front contract](../../003-card-front-template/contracts/card-front.md) and the
[back contract](../../004-card-back-template/contracts/card-back.md).

## Front

| Zone | Prints |
| --- | --- |
| `title bar` | `name` |
| `type line` | Class feature icon, then "Level `level` `Class`", with ", `subclass`" after it if `subclass` isn't `null`, such as "Level 3 Fighter, Champion" |
| action, at the right of the type line | "Action", "Bonus action" or "Reaction" with its icon, or `activationTime` with no icon, or, if `actionType` is `null` and there is no `activationTime`, "No action" for a feature with `uses` and "Always on" for one without |
| `art` | Picture, or the class feature icon with "Class feature"; never a badge |
| `rolls` | Up to two rolls, or "No roll of its own" |
| `text` | `summary`, save result, "By level: `scaling`" if it has `scaling`, then "Tip: `tip`" |
| `footer` | `range`, then `uses`, separated by a comma. Parts the feature doesn't have are left out |

The title bar is `#28104A` with white text, front and back. Only the footer's first word starts with a capital.

### Rolls

| Roll | Heading | Dice line | Label |
| --- | --- | --- | --- |
| Second Wind | Healing | `1d10 + ◯` | FIGHTER LEVEL |
| Sneak Attack | Extra damage | `1d6` | just the dice |
| Bardic Inspiration | Inspiration die | `1d6` | just the dice |
| Any roll with a formula of only whole numbers | as usual | a number, no circle | set by the feature |

In a filled deck, the circle holds the total, `PROF` always counts, and `LEVEL` is the character's level in the
card's class. Dice, `uses` and `scaling` print the same in blank and filled decks.

## Rules back

| Part | Heading, in bold | Text |
| --- | --- | --- |
| Rules | none | `rules` |
| By level, if it has `scaling` | By level | `scaling` |

The footer is the card ID. Picture backs are the same as for any other card.
