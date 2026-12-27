# Research: Feat Cards

**Date**: 2026-12-27 | **Plan**: [plan.md](./plan.md)

## 1. Type name and folder

- **Decision**: `"type": "feat"`, in `cards/feats/`.
- **Rationale**: it follows the other types, with one folder for each.
- **Alternatives considered**: one `feature` type for feats and class features. Class features need a class and
  level, have no specification yet, and the constitution asks for one per type.

## 2. Type line

- **Decision**: built from `category`: "Origin feat", "General feat", "Fighting style feat", "Epic boon feat".
- **Rationale**: as on magic items, the words can't disagree with the field.
- **Alternatives considered**: a `typeLine` field, which only adds a way to be wrong.

## 3. Prerequisite

- **Decision**: a required `prerequisite`, which is text or `null`. It prints on the back only, as written.
- **Rationale**: leaving it out is an error, so a forgotten one is noticed. Text covers every form, such as
  "Level 4+, Strength or Dexterity 13+", and the generator doesn't check it.
- **Alternatives considered**: separate level, ability and feature fields, which nothing would use. Optional
  text, which would hide a mistake.

## 4. Activation

- **Decision**: the magic item fields and rules, shared: `actionType` is required and can be `null`, and
  `activationTime` gives a longer time.
- **Rationale**: the same words already mean the same thing on another card. Alert, Magic Initiate, Grappler,
  Archery and Boon of Fate take no action of their own. A feat with `uses` then prints "No action", and any
  other "Always on", because Boon of Fate isn't on once it has been used.
- **Alternatives considered**: a "When it happens" value for feats such as Boon of Fate, which adds a term for
  new players to learn. The summary says when it applies.

## 5. How often it can be used

- **Decision**: an optional `uses` text, printed in the footer after the range, such as "60 ft, once, back
  on Initiative or a rest". The back has the exact rule.
- **Rationale**: feat limits are worded in many ways, and none of the six has a count to track.
- **Alternatives considered**: the magic item `charges` field, which has a number and a way to regain it that
  don't fit "once per turn".

## 6. Named rolls

- **Decision**: a new kind, `named`, on feats only, with `heading`, `dice` and an optional `formula`. Dice that
  start with `1d20` print as `d20`, as on attack rolls. With no formula, the label is "just the dice", because "no
  bonus" would contradict Boon of Fate's heading, "Bonus or penalty".
- **Rationale**: Alert (`1d20` with DEX + PROF) and Boon of Fate (`2d4`) are neither attacks, damage, healing nor
  saves. One kind covers both, and the drawing code already handles a heading, dice, circle and label.
- **Alternatives considered**: an `initiative` kind, which wouldn't cover Boon of Fate. An optional heading on
  existing kinds, which would make a "damage" roll that isn't damage. Allowing it on every type, which no
  supplied card needs.

## 7. Fixed numbers

- **Decision**: the magic item rule, with the label "set by the feat". A bonus in both the dice and a fixed
  formula is refused.
- **Rationale**: without it, a feat with a formula of `[2]` would print an empty circle labelled "2".
- **Alternatives considered**: refusing fixed formulas on feats, which needs its own rule and message.

## 8. Words for no rolls

- **Decision**: "No roll of its own" on feats. Other cards keep "No roll needed".
- **Rationale**: Archery changes a roll, so "No roll needed" would mislead.

## 9. Colour and icon

- **Decision**: dark wine `#4A0F2A` and one `feat` icon: a five-pointed star.
- **Rationale**: white on it is 15.1:1. Of twelve candidates, it was the furthest from its nearest colour among
  the ten bars and the border: a CIE76 difference of 28.5, from enchantment's rose. A star is solid and simple, so
  it reads at 2.6 mm and differs in outline from the sword, the gem and the school icons. The icon is checked
  beside the others in greyscale when drawn, and redrawn if it looks like one of them.
- **Alternatives considered**: greens, all within 23 of necromancy or conjuration. Charcoal, 13 from the border.
  A colour or icon for each category, ruled out in the spec.

## 10. Values of the test cards

Checked on 2026-12-27 against the 2024 SRD document on Open5e (`srd-2024`).

| Card | File ID | Checked values |
| --- | --- | --- |
| Alert | `alert` | Origin, no prerequisite. Add your Proficiency Bonus to Initiative. Right after rolling, swap Initiative with one willing ally in the same combat, unless either is Incapacitated. |
| Magic Initiate | `magic-initiate` | Origin, no prerequisite. Two cantrips from the Cleric, Druid or Wizard list, cast with INT, WIS or CHA. One level 1 spell from that list, always prepared, cast once per Long Rest without a slot, or with slots. One spell can be replaced at each new level. Can be taken more than once, with a different list each time. |
| Grappler | `grappler` | General. Level 4+, Strength or Dexterity 13+. +1 STR or DEX, to a maximum of 20. Damage and Grapple with one Unarmed Strike hit, once per turn. Advantage on attacks against a creature you grapple. No extra movement to move one your size or smaller. |
| Archery | `archery` | Fighting Style. Needs the Fighting Style feature. +2 to attack rolls with Ranged weapons. |
| Boon of Fate | `boon-of-fate` | Epic Boon. Level 19+. +1 to one ability score, to a maximum of 30. When you or a creature within 60 feet succeeds or fails on a D20 Test, roll 2d4 as a bonus or penalty. Once until you roll Initiative or finish a Short or Long Rest. |
| Boon of the Night Spirit | `boon-of-the-night-spirit` | Epic Boon. Level 19+. +1 to one ability score, to a maximum of 30. In Dim Light or Darkness: Invisible as a Bonus Action, ending right after you take an action, Bonus Action or Reaction; and Resistance to all damage except Psychic and Radiant. |

- **Fit**: draft summaries, full SRD text, and prerequisites were printed on 2026-12-27 as stand-in magic items at
  standard size. All six fitted. Magic Initiate's 756 characters fill about two thirds of the back, and "Boon
  of the Night Spirit" takes two title lines beside "Bonus action". Mini cards are the same card scaled.
- **"Boon" and ability scores**: the front leaves out the ability score increase, which happens once and is on the
  back.

## 11. Test deck

- **Decision**: `decks/feats.json`, blank, with the six cards. Filled results are tested with a character given
  in the test. The other decks don't change.
- **Rationale**: the saved positions in `tests/fixtures/step5-positions.json` depend on two of those decks.
