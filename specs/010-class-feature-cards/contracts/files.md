# File Contract: Class Features

A class feature is `cards/class-features/<id>.json`. The general rules, the fields of every card, rolls and
deck files are in the [file guide](../../002-card-data-loader/contracts/files.md). A class feature differs in
one of those shared fields: it has no `typeLine`, because the card prints its level, class and subclass there.

## Class feature fields

| Field | Accepts | Required |
| --- | --- | --- |
| `class` | `barbarian`, `bard`, `cleric`, `druid`, `fighter`, `monk`, `paladin`, `ranger`, `rogue`, `sorcerer`, `warlock`, `wizard` | yes |
| `subclass` | text, such as `"Champion"`, or `null` for a feature of the class itself | yes |
| `level` | whole number from 1 to 20, the level the feature comes at | yes |
| `actionType` | `action`, `bonus`, `reaction`, or `null` if it takes none of these | yes |
| `activationTime` | text, such as `"1 minute"`, for a feature that takes longer | no |
| `abilityKind` | `triggered` or `passive`. See [the ability banner guide](../../011-ability-banner/contracts/files.md) | if `actionType` is `null` and there is no `activationTime` |
| `condition` | text. See [the ability banner guide](../../011-ability-banner/contracts/files.md) | on a reaction or a triggered feature |
| `range` | text | no |
| `uses` | text, such as `"Once per turn"` | no |
| `scaling` | text saying how dice, bonuses or uses grow with level | no |

- `actionType`, `activationTime` and `uses` work as on feats: with `actionType` `null` and no `activationTime`,
  the card needs an `abilityKind`.
- If only part of a feature takes an action, use that action and cover the rest in `summary`.
- Write the rolls, dice and uses for the level the feature comes at. Put how they grow in `scaling`.
- A later feature that improves this one, such as Font of Inspiration, gets its own card.
- If a feature changes a roll on another card, name the roll and the change in `summary`. The other card doesn't
  change.
- Leave out the player's choices, such as which Fighting Style they picked.
- Features with the same name in two classes need different IDs, such as `unarmored-defense-monk`.

## Rolls

Class features accept every roll kind a feat does, including `named`, described in the
[feat guide](../../009-feat-cards/contracts/files.md#named-rolls). Their formulas can also use `LEVEL`, the
character's level in the card's `class`. No other card type can use `LEVEL`.

## Class levels in a deck

A filled deck that has a card whose formula uses `LEVEL` needs that class's level:

```json
"character": {
  "modifiers": { "STR": 3, "DEX": 2, "CON": 2 },
  "proficiency": 2,
  "classLevels": { "fighter": 3, "rogue": 2 }
}
```

Each level is a whole number from 1 to 20, and together they add up to 20 or less.

## Examples

```json
{
  "id": "second-wind",
  "type": "class-feature",
  "edition": "2024",
  "name": "Second Wind",
  "class": "fighter",
  "subclass": null,
  "level": 1,
  "actionType": "bonus",
  "summary": "Draw on your stamina to regain Hit Points.",
  "rules": "…",
  "rolls": [
    { "kind": "heal", "dice": "1d10", "formula": ["LEVEL"] }
  ],
  "uses": "2 uses, one back on a Short Rest",
  "scaling": "3 uses at 4, 4 uses at 10."
}
```

```json
{
  "id": "sneak-attack",
  "type": "class-feature",
  "edition": "2024",
  "name": "Sneak Attack",
  "class": "rogue",
  "subclass": null,
  "level": 1,
  "actionType": null,
  "abilityKind": "triggered",
  "condition": "when your attack hits",
  "summary": "…",
  "rules": "…",
  "rolls": [
    { "kind": "named", "heading": "Extra damage", "dice": "1d6" }
  ],
  "uses": "Once per turn",
  "scaling": "+1d6 at every odd Rogue level: 2d6 at 3, 3d6 at 5 … 10d6 at 19."
}
```
