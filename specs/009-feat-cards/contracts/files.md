# File Contract: Feats

A feat is `cards/feats/<id>.json`. The general rules, the fields of every card, rolls and deck files are in the
[file guide](../../002-card-data-loader/contracts/files.md). A feat differs in one of those shared fields: it
has no `typeLine`, because the card prints its category there.

## Feat fields

| Field | Accepts | Required |
| --- | --- | --- |
| `category` | `origin`, `general`, `fighting style`, `epic boon` | yes |
| `prerequisite` | text, such as `"Level 4+"`, or `null` if there is none | yes |
| `actionType` | `action`, `bonus`, `reaction`, or `null` if it takes none of these | yes |
| `activationTime` | text, such as `"1 minute"`, for a feat that takes longer | no |
| `range` | text | no |
| `uses` | text, such as `"Once per turn"` | no |

- For a feat that takes no action, set `actionType` to `null` and leave out `activationTime`. It prints "No action"
  if it has `uses`, and "Always on" if it doesn't. For one that takes
  longer, set `actionType` to `null` and give the time.
- If only part of a feat takes an action, use that action and cover the rest in `summary`.
- If a feat can be taken more than once, say so in `rules`.
- Don't tell the player in `summary` to add something that a circle already includes.
- If a feat changes a roll on another card, name the roll and the change in `summary`. The other card doesn't
  change.
- Leave out the player's choices, such as which spells they picked.

## Named rolls

Only feats have this kind of roll. Use it for a roll that isn't an attack, damage, healing or a save.

| Field | Accepts | Required |
| --- | --- | --- |
| `kind` | `named` | yes |
| `heading` | text, such as `"Initiative"` | yes |
| `dice` | dice, such as `1d20` | yes |
| `formula` | list of terms, for a circle | no |

`1d20` prints as `d20`. A formula of only whole numbers prints as a number with no circle, as on magic items.
Write a fixed bonus once, in `formula` or in `dice`.

## Examples

```json
{
  "id": "alert",
  "type": "feat",
  "edition": "2024",
  "name": "Alert",
  "category": "origin",
  "prerequisite": null,
  "actionType": null,
  "summary": "Your Initiative roll includes your Proficiency Bonus. After rolling, you can swap Initiative with a willing ally.",
  "rules": "…",
  "rolls": [
    { "kind": "named", "heading": "Initiative", "dice": "1d20", "formula": ["DEX", "PROF"] }
  ]
}
```

```json
{
  "id": "boon-of-fate",
  "type": "feat",
  "edition": "2024",
  "name": "Boon of Fate",
  "category": "epic boon",
  "prerequisite": "Level 19+",
  "actionType": null,
  "summary": "When a creature succeeds or fails on a d20 roll, add or subtract 2d4.",
  "rules": "…",
  "rolls": [
    { "kind": "named", "heading": "Bonus or penalty", "dice": "2d4" }
  ],
  "range": "60 ft",
  "uses": "Once, back on Initiative or a rest"
}
```
