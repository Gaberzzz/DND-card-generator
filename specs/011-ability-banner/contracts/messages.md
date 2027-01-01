# Message Contract: Ability Banner

Messages keep the existing form: `Error: <file>: <field>: <message>`. Exit codes, options and output files don't
change.

## New errors

| Mistake | Field | Message |
| --- | --- | --- |
| No action, no longer time and no kind | `abilityKind` | missing. Use triggered or passive, because this card takes no action. |
| A kind of "active" | `abilityKind` | "active" isn't accepted. Use triggered or passive. |
| A kind beside an action, bonus action or reaction | `abilityKind` | can only be used when actionType is null. |
| A kind beside a longer time | `abilityKind` | can't be used with activationTime. Keep one. |
| A kind on a weapon or spell | `abilityKind` | isn't part of the format. |
| A reaction with no condition | `condition` | missing. Say when the reaction can be used, such as "when an attack hits you". |
| A triggered card with no condition | `condition` | missing. Say what triggers it, such as "when your attack hits". |
| A passive card whose condition starts another way | `condition` | must start with "while" on a passive card, or be left out if it is always on. |
| A blank condition | `condition` | "" isn't accepted. Use text that isn't blank. |

Each mistake is reported once. A missing or wrong `abilityKind` gives no `condition` error as well, because what the
condition needs isn't known.

## Text that doesn't fit

The new zone is `front ability banner`, such as:

```text
Error: cards/feats/alert.json: front ability banner: 2.4 mm too wide. Shorten condition.
```

| Zone | Fields named |
| --- | --- |
| `front ability banner` | `condition` if the card has one, and `activationTime` or a spell's `castingTime` if the card prints it |
| `front type line` | As before, without `activationTime` and `castingTime`. A card whose type line is built only from fixed lists names `category`, or `class` on a class feature |

## Changed warning

Art below 626 × 260 px gets the existing warning with that size in it.
