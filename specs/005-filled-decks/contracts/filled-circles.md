# Contract: Filled Circles

What prints in and under a circle when a deck has `"fill": true`. Everything else on the front follows
the [step 3 contract](../../003-card-front-template/contracts/card-front.md), and backs follow the
[step 4 contract](../../004-card-back-template/contracts/card-back.md). A blank deck prints exactly as before.

## Turning on filling

```json
{
  "name": "Starter wizard",
  "edition": "2024",
  "fill": true,
  "character": {
    "modifiers": { "STR": -1, "DEX": 2, "CON": 1, "INT": 3, "WIS": 1, "CHA": 0 },
    "proficiency": 2,
    "spellAbility": "INT",
    "proficientWeapons": ["shortbow"]
  },
  "cards": [{ "id": "burning-hands" }]
}
```

The character needs only the fields its cards' formulas use. With `"fill": false`, or `fill` left out,
every circle prints empty and the character is only checked for wrong values.

## What each term adds

| Term in a formula | Adds |
| --- | --- |
| `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA` | That modifier |
| `FINESSE` | The higher of the STR and DEX modifiers |
| `SPELL` | The modifier of `spellAbility` |
| `PROF` on a spell | `proficiency` |
| `PROF` on a weapon listed in `proficientWeapons` | `proficiency` |
| `PROF` on any other weapon | Nothing |
| `PROF` on a magic weapon | `proficiency` if its `baseWeapon` is in `proficientWeapons`, otherwise nothing |
| `PROF` on any other magic item | `proficiency` |
| `PROF` on a feat | `proficiency` |
| `PROF` on a class feature | `proficiency` |
| `LEVEL`, on a class feature only | `classLevels.<class>`, the character's level in the card's class |
| A whole number, such as `8` | That number |

On a magic item, feat or class feature, a formula of only whole numbers has no circle in any deck. Its total is
[printed](../../008-magic-item-cards/contracts/card.md#fixed-numbers) instead.

## What prints

| Roll | Total | Prints |
| --- | --- | --- |
| Attack, damage or healing | 5 | `d20 + (5)` |
| Attack, damage or healing | 0 | `d20 + (0)` |
| Attack, damage or healing | −1 | `d20 + (−1)` |
| Save | 13 | `DC (13)` |

`( )` is the circle. The `+` or `DC` before it is always printed, as in a blank deck. The number is 11 pt
bold, centred, in the same circle and the same place as a blank deck. A roll with no
circle in a blank deck has none in a filled deck either.

## Labels

| Card | Formula | Label |
| --- | --- | --- |
| Any spell, or a proficient weapon | `["DEX", "PROF"]` | DEX + PROF, the same as a blank deck |
| A weapon not in `proficientWeapons` | `["STR", "PROF"]` | STR, not proficient |
| A weapon not in `proficientWeapons` | `["PROF"]` | not proficient |
| Any card | a formula without `PROF` | the same as a blank deck |
