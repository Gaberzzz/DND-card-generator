# File Contract: Ability Kind and Condition

These fields are added to the card files in the
[file guide](../../002-card-data-loader/contracts/files.md) and the guides for
[magic items](../../008-magic-item-cards/contracts/files.md), [feats](../../009-feat-cards/contracts/files.md) and
[class features](../../010-class-feature-cards/contracts/files.md).

| Field | Accepts | Required |
| --- | --- | --- |
| `abilityKind` | `triggered`, `passive` | only on a magic item, feat or class feature with `actionType` `null` and no `activationTime` |
| `condition` | short text saying when the card applies | on a triggered card and every reaction |

## Which kind?

- **Triggered**: the player has to decide, roll or spend something when it happens. Say when: `"when your attack hits"`.
- **Passive**: it applies by itself. If it needs something to stay true, say so, starting with "while":
  `"while you wear no armor"`. Leave `condition` out if it always applies, and the card prints "always on".
- If a card has several abilities, use its main one and cover the rest in `summary`.
- An action, bonus action, reaction or longer time already decides the kind, so leave `abilityKind` out.

## Writing a condition

- Start with a small letter and leave out the full stop.
- It must fit on one line, which is about 35 letters after "Reaction" and 30 after "Bonus action".
- Don't repeat it in `summary`. Put anything it leaves out there, and the exact rule in `rules`.
- Put how often the card can be used in `uses`, not here.

## Examples

```json
"actionType": null,
"abilityKind": "triggered",
"condition": "when your attack hits",
```

```json
"actionType": null,
"abilityKind": "passive",
"condition": "while you wear no armor",
```

```json
"actionType": "reaction",
"condition": "when an attacker you see hits you",
```

## Existing card files

A card with `actionType` `null` and no `activationTime`, and any reaction, needs these fields before it prints again.
This includes cards you wrote yourself. All other cards stay valid as they are.
