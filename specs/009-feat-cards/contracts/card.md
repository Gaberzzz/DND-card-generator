# Card Contract: Feats

What prints where. Zone positions, sizes and everything not listed here follow the
[front contract](../../003-card-front-template/contracts/card-front.md) and the
[back contract](../../004-card-back-template/contracts/card-back.md).

## Front

| Zone | Prints |
| --- | --- |
| `title bar` | `name` |
| action, at the right of the type line | "Action", "Bonus action" or "Reaction" with its icon, or `activationTime` with no icon, or, if `actionType` is `null` and there is no `activationTime`, "No action" for a feat with `uses` and "Always on" for one without |
| `art` | Picture, or the feat icon with "Feat"; never a badge |
| `type line` | Feat icon, then "Origin feat", "General feat", "Fighting style feat" or "Epic boon feat" |
| `rolls` | Up to two rolls, or "No roll of its own" |
| `text` | `summary`, save result, `tip` |
| `footer` | `range`, then `uses`, separated by a comma. Parts the feat doesn't have are left out |

The title bar is `#4A0F2A` with white text, front and back. Only the footer's first word starts with a capital,
such as "60 ft, once, back on Initiative or a rest".

### Rolls

| Roll | Heading | Dice line | Label |
| --- | --- | --- | --- |
| Alert | Initiative | `d20 + ◯` | DEX + PROF |
| Boon of Fate | Bonus or penalty | `2d4` | just the dice |
| Any roll with a formula of only whole numbers | as usual | a number, no circle | set by the feat |

A `damage` roll with no formula still says "no bonus", as on other cards.

In a filled deck, the circle holds the total and `PROF` always counts.

## Rules back

| Part | Heading, in bold | Text |
| --- | --- | --- |
| Rules | none | `rules` |
| Prerequisite, unless it is `null` | Prerequisite | `prerequisite`, as written |

The footer is the card ID. Picture backs are the same as for any other card.
