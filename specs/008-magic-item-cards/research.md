# Research: Magic Item Cards

**Date**: 2026-12-27 | **Plan**: [plan.md](./plan.md)

## 1. Type name and folder

- **Decision**: `"type": "magic-item"`, in `cards/magic-items/`.
- **Rationale**: it leaves room for ordinary gear later, and matches one folder for each type.
- **Alternatives considered**: `item`, which is unclear once ordinary gear exists. An `item` flag on weapon
  cards, which can't describe a ring or potion.

## 2. Type line

- **Decision**: built from `category` and `rarity`, such as "Wand, rare". `typeLine` isn't a magic item field.
- **Rationale**: FR-018 says the printed words must always match the fields. Building the line makes a
  mismatch impossible, with no extra check.
- **Alternatives considered**: writing `typeLine` as other cards do and comparing it, which only adds a way to
  be wrong.

## 3. Magic weapons

- **Decision**: a magic item of category `weapon` has `baseWeapon`, the ID of a weapon card. Magic
  ammunition has `ammunition: true` instead. Range, properties, two-handed damage and mastery come from that card. The magic item
  writes its own rolls, with the bonus in the formulas.
- **Rationale**: each rule keeps one source, as Principle IV asks, and the base ID also settles proficiency.
  Writing the rolls out keeps extra damage or a changed die possible. Naming ammunition means a sword can't
  lose its range, properties and mastery without an error.
- **Alternatives considered**: `baseWeapon: null` for ammunition, which would also accept a sword with no base.
  Repeating all weapon fields, which can disagree with the weapon card. Adding
  the bonus automatically from a `bonus` field, which hides the roll from the card file and can't cover
  items that change only one roll.

## 4. Numbers set by the item

- **Decision**: on a magic item, a formula made only of whole numbers prints its total with no circle,
  labelled "set by the item". Wand of Fireballs uses `[15]`, and Potion of Healing uses `2d4` with `[2]`.
  Dice that already hold a bonus are refused beside such a formula, so nothing is added twice.
- **Rationale**: the file format for rolls doesn't change, and nothing in the formula depends on a
  character. Filled decks need no stats for it, because the loader only asks about named terms.
- **Alternatives considered**: a new `dc` field or roll kind, which would be a second way to write the same
  number. Applying the rule to every card type, which could change weapon and spell output (FR-025).

## 5. Attunement

- **Decision**: one required field, `attunement`: `true`, `false`, or who can attune, such as
  `"a spellcaster"`.
- **Rationale**: "who" without "needs it" can't be written, so no rule between fields is needed.
- **Alternatives considered**: two fields, which need a rule and a message to keep them in step.

## 6. Activation

- **Decision**: `actionType` is required, and can be `null`. With `null`, `activationTime` gives a longer time in
  words, and without it the card prints "Always on".
- **Rationale**: a forgotten `actionType` is an error instead of a card that wrongly says "Always on". The front
  matches how spells show a longer casting time. The 2024 Magic and Utilize actions print as
  "Action", with details in the rules text.
- **Alternatives considered**: a new action type for the Magic action, which adds an icon and a word that a
  new player doesn't need in order to know what the item costs.

## 7. Charges and single use

- **Decision**: `charges` with `max` and `regain` (text or `null`), or `singleUse: true`. Both is an error. The
  footer shows "7 charges" or "One use", and the back explains how charges return.
- **Rationale**: the front answers "how many", and the longer sentence goes where there is room.
- **Alternatives considered**: free text, which can't be checked or placed in two zones.

## 8. Colour and icons

- **Decision**: midnight blue `#1F2A44`, one `magic-item` icon and one `attunement` icon.
- **Rationale**: white on it is 14.3:1, far above 4.5:1. It is darker than every other bar in greyscale, though
  the icon and words carry the meaning. An item's category is already a word, as melee or ranged is for
  weapons, so one icon is enough.
- **Alternatives considered**: an icon for each of nine categories, or a colour for each rarity, both ruled out
  in the spec.

## 9. Values of the test cards

Checked on 2026-12-27 against the 2024 SRD document on Open5e (`srd-2024`), and against
`data/srd-5.2/spells.json` for the spells.

| Card | File ID | Checked values |
| --- | --- | --- |
| Potion of Healing | `potion-of-healing` | Common. Bonus Action to drink it or give it to a creature within 5 feet. Regains 2d4 + 2. |
| Wand of Fireballs | `wand-of-fireballs` | Rare, attunement by a spellcaster. 7 charges, up to 3 at a time. Fireball, DC 15: DEX, 150 ft, 20 ft radius, 8d6 fire, half on a success; +1 level for each extra charge. Regains 1d6 + 1 at dawn. Last charge: roll 1d20, destroyed on a 1. |
| Staff of Fire | `staff-of-fire` | Very rare, attunement by a druid, sorcerer, warlock or wizard. Resistance to fire. 10 charges: Burning Hands 1 (3d6), Fireball 3 (8d6), Wall of Fire 4 (5d8), all DEX saves for half against the holder's DC. Regains 1d6 + 4 at dawn. Last charge as for the wand. |
| Cloak of Protection | `cloak-of-protection` | Uncommon, attunement. +1 to AC and saving throws while worn. |
| Bag of Holding | `bag-of-holding` | Uncommon, no attunement. 500 lb, 64 cubic feet, weighs 5 lb. Utilize action to take an item out. |
| +1 Longsword | `longsword-plus-1` | Uncommon, no attunement. +1 to attack and damage rolls. |

- **Staff of Fire's rolls**: only the DEX save goes in the rolls zone, because the damage depends on the spell.
  The front text gives each spell's cost and dice.
- **Bag of Holding's rules**: the SRD text is 1,114 characters. A back holds about 900 characters of rules
  beside other parts, so the text is shortened if the fit check refuses it. (When built, the full text fitted, because
  this card has no other parts.)

## 10. Test deck

- **Decision**: `decks/magic-items.json`, blank, with the six cards. Filled results are tested with a character
  given in the test. `decks/test-cards.json` and `decks/starter-wizard.json` don't change.
- **Rationale**: the saved positions in `tests/fixtures/step5-positions.json` depend on those two decks.
