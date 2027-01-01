# File Contract: Cards and Decks

Files are JSON in UTF-8. Unknown fields are errors. "Text" can't be blank. Complete examples are in
[docs/product-spec.md](../../../docs/product-spec.md).

## Card files

A card is `cards/weapons/<id>.json`, `cards/spells/<id>.json`, `cards/magic-items/<id>.json`,
`cards/feats/<id>.json` or `cards/class-features/<id>.json`. [Magic items](../../008-magic-item-cards/contracts/files.md),
[feats](../../009-feat-cards/contracts/files.md) and [class features](../../010-class-feature-cards/contracts/files.md) have their own guides for the fields that only they have. An ID uses lower-case letters and
digits, with single hyphens between them.

### Every card

| Field | Accepts | Required |
| --- | --- | --- |
| `id` | the file name without `.json` | yes |
| `type` | `weapon`, `spell`, `magic-item`, `feat`, `class-feature`, matching the folder | yes |
| `edition` | `"2014"`, `"2024"`, as text | yes |
| `name`, `summary`, `rules` | text | yes |
| `rolls` | list of 0 to 2 rolls | yes |
| `tip` | text | no |
| `art` | image path from the project folder | no |

### Weapons also have

| Field | Accepts | Required |
| --- | --- | --- |
| `typeLine` | text | yes |
| `actionType` | `action`, `bonus`, `reaction` | yes |
| `range` | `normal`: feet above 0. `long`: a larger number or `null`. Both are needed. | yes |
| `properties` | list, which can be empty, of `ammunition`, `finesse`, `heavy`, `light`, `loading`, `reach`, `thrown`, `two-handed`, `versatile` | yes |
| `altDamage` | `label` (text) and `dice` | no |
| `mastery` | `name` and `text` (both text) | no |
| `condition` | text. See [the ability banner guide](../../011-ability-banner/contracts/files.md) | on a reaction |

### Spells also have

| Field | Accepts | Required |
| --- | --- | --- |
| `typeLine` | text | yes |
| `level` | 0 to 9; 0 is a cantrip | yes |
| `school` | `abjuration`, `conjuration`, `divination`, `enchantment`, `evocation`, `illusion`, `necromancy`, `transmutation` | yes |
| `castingTime`, `range`, `duration` | text | yes |
| `concentration`, `ritual` | `true`, `false` | yes |
| `components` | `v` and `s`: `true` or `false`. `m`: text or `null`. All are needed. | yes |
| `actionType` | `action`, `bonus`, `reaction`; leave out for longer casting times | no |
| `area`, `scaling` | text | no |
| `condition` | text. See [the ability banner guide](../../011-ability-banner/contracts/files.md) | on a reaction |

### Rolls

| `kind` | Required | Optional |
| --- | --- | --- |
| `attack` | `formula` | |
| `damage` | `dice`, `damageType` | `formula`, `count` with `countLabel` |
| `save` | `ability`, `onSuccess`, `formula` | |
| `heal` | `dice`, `formula` | `count` with `countLabel` |
| `auto` | `dice`, `damageType` | `count` with `countLabel` |

Feats and class features also have a `named` roll, described in [the feat guide](../../009-feat-cards/contracts/files.md#named-rolls).
Class feature formulas can also use `LEVEL`, described in [their guide](../../010-class-feature-cards/contracts/files.md#rolls).

| Field | Accepts |
| --- | --- |
| `formula` | list of 1 or more: `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`, `PROF`, `SPELL`, `FINESSE` or whole numbers |
| `ability` | `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA` |
| `onSuccess` | `half`, `none` |
| `dice` | such as `1d8` or `1d4 + 1`, using d4, d6, d8, d10, d12 or d20 |
| `damageType` | `acid`, `bludgeoning`, `cold`, `fire`, `force`, `lightning`, `necrotic`, `piercing`, `poison`, `psychic`, `radiant`, `slashing`, `thunder` |
| `count` | whole number from 2 |
| `countLabel` | text, such as `darts` |

## Deck files

A deck can have any path.

| Field | Accepts | Required |
| --- | --- | --- |
| `name` | text | yes |
| `edition` | `"2014"`, `"2024"`; every card must match | yes |
| `cards` | list of 1 or more entries, each with an `id` and a `qty` from 1 (default 1) | yes |
| `fill` | `true`, `false` (default) | no |
| `back` | `rules` (default), `art` | no |
| `backArt` | path to an image, from the project folder; used only when `back` is `art` | no |
| `character` | the fields below | only if a filled deck needs them |

| `character` field | Accepts |
| --- | --- |
| `modifiers` | any of the six abilities, each from -5 to 10 |
| `proficiency` | 2 to 6 |
| `spellAbility` | one of the six abilities |
| `proficientWeapons` | list, which can be empty, of weapon card IDs |

Every `character` field is optional on its own. With `fill: true`, the values used by the deck's
formulas become required, as listed in FR-015 of the [spec](../spec.md).
