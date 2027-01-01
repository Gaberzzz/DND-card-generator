# File Contract: Magic Items

A magic item is `cards/magic-items/<id>.json`. The general rules, the fields of every card, rolls and deck
files are in the [file guide](../../002-card-data-loader/contracts/files.md). A magic item differs in one of
those shared fields: it has no `typeLine`, because the card prints its category and rarity there.

## Magic item fields

| Field | Accepts | Required |
| --- | --- | --- |
| `category` | `armor`, `potion`, `ring`, `rod`, `scroll`, `staff`, `wand`, `weapon`, `wondrous item` | yes |
| `rarity` | `common`, `uncommon`, `rare`, `very rare`, `legendary`, `artifact` | yes |
| `attunement` | `true`, `false`, or who can attune, such as `"a spellcaster"` | yes |
| `actionType` | `action`, `bonus`, `reaction`, or `null` if it takes none of these | yes |
| `activationTime` | text, such as `"1 minute"`, for an item that takes longer | no |
| `abilityKind` | `triggered` or `passive`. See [the ability banner guide](../../011-ability-banner/contracts/files.md) | if `actionType` is `null` and there is no `activationTime` |
| `condition` | text. See [the ability banner guide](../../011-ability-banner/contracts/files.md) | on a reaction or a triggered item |
| `baseWeapon` | ID of a weapon card | only for a `weapon`, and then yes, except for ammunition |
| `ammunition` | `true`, `false`; `true` for magic ammunition, which has no `baseWeapon` | no, and only for a `weapon` |
| `range`, `duration` | text | no |
| `charges` | `max`: whole number from 1. `regain`: text, or `null` if they never come back. Both are needed. | no |
| `singleUse` | `true`, `false` | no |

- For an item that takes no action, set `actionType` to `null`, leave out `activationTime` and give its `abilityKind`. For one that takes
  longer, set `actionType` to `null` and give the time.
- Don't use both `charges` and `singleUse: true`.
- An item whose rarity varies needs one card for each version.

## Magic weapons

`baseWeapon` brings in the weapon's range, properties, two-handed damage and mastery, so don't write them
again. Write the rolls in full, with the magic bonus as the last term. Don't write a `range`.

```json
{
  "id": "longsword-plus-1",
  "type": "magic-item",
  "edition": "2024",
  "name": "+1 Longsword",
  "category": "weapon",
  "rarity": "uncommon",
  "attunement": false,
  "baseWeapon": "longsword",
  "actionType": "action",
  "summary": "A magic blade that hits more often and harder.",
  "rules": "You have a +1 bonus to attack rolls and damage rolls made with this magic weapon.",
  "rolls": [
    { "kind": "attack", "formula": ["STR", "PROF", 1] },
    { "kind": "damage", "dice": "1d8", "damageType": "slashing", "formula": ["STR", 1] }
  ]
}
```

In a filled deck, list the base weapon in `proficientWeapons`, such as `longsword`, not the magic item.

## Numbers set by the item

Write a number that is the same for everyone as a formula of whole numbers. It prints as a number, with no
circle. Write a fixed bonus once: healing of 2d4 + 2 is `"dice": "2d4"` with `"formula": [2]`, not dice of
`2d4 + 2`.

```json
{
  "id": "wand-of-fireballs",
  "type": "magic-item",
  "edition": "2024",
  "name": "Wand of Fireballs",
  "category": "wand",
  "rarity": "rare",
  "attunement": "a spellcaster",
  "actionType": "action",
  "summary": "Spend 1 charge to cast Fireball in a 20 ft radius.",
  "rules": "…",
  "rolls": [
    { "kind": "save", "ability": "DEX", "onSuccess": "half", "formula": [15] },
    { "kind": "damage", "dice": "8d6", "damageType": "fire" }
  ],
  "range": "150 ft",
  "charges": { "max": 7, "regain": "Regains 1d6 + 1 charges each day at dawn." }
}
```

Use the character's terms, such as `[8, "PROF", "SPELL"]`, for an item that uses its holder's numbers.
