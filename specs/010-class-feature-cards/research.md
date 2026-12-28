# Research: Class Feature Cards

**Date**: 2026-12-28 | **Plan**: [plan.md](./plan.md)

## 1. Type name and folder

- **Decision**: `"type": "class-feature"`, in `cards/class-features/`.
- **Rationale**: it follows the other types, with one folder for each, and `magic-item` already shows the
  hyphenated form.
- **Alternatives considered**: `feature`, which is vague next to "feat"; folding class features into feats,
  which the constitution's one specification per type rules out.

## 2. Class, subclass and level

- **Decision**: `class` from the twelve SRD classes, in lower case; `subclass` as text or `null`, required;
  `level` as a whole number from 1 to 20, required.
- **Rationale**: a fixed class list catches spelling mistakes, which matter because `LEVEL` looks the class up
  in the deck. Subclass works like a feat's prerequisite: leaving it out is an error, so it is never forgotten.
  The SRD's subclass names are written as they read, such as "Champion" or "Path of the Berserker".
- **Alternatives considered**: a list of subclasses, which would need updating with every subclass and doesn't
  help `LEVEL`, because subclass features use the class's level. Free text for the class, which would leave a
  circle empty on a typo.

## 3. Type line

- **Decision**: built from the fields: "Level 1 Barbarian", or "Level 3 Fighter, Champion".
- **Rationale**: as on magic items and feats, the words can't disagree with the fields. It reads like a spell's
  "Level 1 evocation". A long subclass name is caught by the fit check, which names `subclass`.
- **Alternatives considered**: "Fighter feature, level 1", which is longer; the subclass on the back only, which
  hides why a level 3 card is in a level 3 deck.

## 4. Activation and words for no rolls

- **Decision**: the feat fields and rules, shared: `actionType` is required and can be `null`, `activationTime`
  gives a longer time, and with neither the card prints "No action" if it has `uses` and "Always on" if it
  doesn't. With no rolls it prints "No roll of its own".
- **Rationale**: Sneak Attack takes no action but is once per turn, and Improved Critical changes a roll on
  another card, which are the cases the feat rules were made for.

## 5. Class levels in the deck

- **Decision**: `character.classLevels`, a group with one optional whole number from 1 to 20 per SRD class,
  such as `{ "fighter": 3, "rogue": 2 }`. The levels must add up to 20 or less. A blank deck doesn't need it.
- **Rationale**: one value per class covers multiclass characters, and `LEVEL` always means the card's own
  class. The 20 limit is the 2024 rules' highest character level.
- **Alternatives considered**: one `level` for the character, which is wrong for multiclass characters; working
  out `proficiency` from the levels, which would change existing decks and is out of scope.

## 6. The `LEVEL` term

- **Decision**: a new formula term, `LEVEL`, accepted only on class features. Its label is the class in capitals,
  then "LEVEL", such as "FIGHTER LEVEL". On any other card type, it is refused with "can only be used on a class
  feature".
- **Rationale**: Second Wind heals 1d10 plus the Fighter level, which depends on the character, so the
  constitution asks for a formula. A label with the class name tells a multiclass player which level to use.
- **Alternatives considered**: `FIGHTER`, `ROGUE` and so on as twelve terms, which would let a Rogue card use a
  Fighter level; allowing `LEVEL` everywhere, where it has no class to mean.

## 7. By level

- **Decision**: an optional `scaling` text. The front prints it in the text zone as "By level: …", after any
  save result and before the tip. The back prints it under the heading "By level", after the rules. A filled
  deck doesn't change it, or the dice and uses.
- **Rationale**: the user chose to show growth in words. A player needs it at the table to roll the right dice,
  so it is on the front, and the back keeps it next to the full rules. The field name matches the spell field
  that does the same job.
- **Alternatives considered**: back only, as spells do, which hides Sneak Attack's dice at the table; a table
  of values by level, which the spec leaves out.

## 8. How often it can be used

- **Decision**: an optional `uses` text, printed in the footer after the range, as on feats. A count that grows
  goes in `scaling`.
- **Rationale**: SRD wording varies, such as "Once per turn", "2 uses, one back on a Short Rest" and Bardic
  Inspiration's Charisma modifier. Words cover all of them without a character's number on the card.
- **Alternatives considered**: a circle for Bardic Inspiration's uses, which the spec leaves out; magic item
  `charges`, whose fixed maximum doesn't fit.

## 9. Fixed numbers

- **Decision**: the magic item and feat rule, with the label "set by the feature".
- **Rationale**: without it, a formula of `[2]` would print an empty circle labelled "2".

## 10. Colour and icon

- **Decision**: deep indigo `#28104A`, not the dark emerald `#0F5546` first written in the spec, and one
  `class-feature` icon: three solid bars rising from left to right, like steps.
- **Rationale**: white on indigo is 16.6:1. The feat colour was chosen as the candidate furthest from its
  nearest colour among the bars and the border, at a CIE76 difference of 28.5. By the same measure, emerald is
  only 15.3 from necromancy's green, and every muted green tried was 25.8 or less. Indigo is 27.0 from midnight
  blue and 27.2 from illusion's purple, the nearest two, and its chroma of 41 sits among the existing bars, so it
  keeps the jewel-tone look. The spec's FR-020 is updated to match. Rising bars stand for gaining levels, and
  their straight edges differ in outline from the circle, triangle and curved arrow of the action icons, the
  star, the gem, the sword and the school icons. The icon is checked beside the others in greyscale when drawn,
  and redrawn if it looks like one of them.
- **Alternatives considered**: emerald and other dark greens, too close to necromancy; saturated blues and
  greens that are further away but look out of place among muted jewel tones; a colour for each class, ruled out
  in the spec; chevrons for the icon, which could look like the bonus action's triangle.

## 11. Values of the test cards

Checked on 2026-12-28 against the 2024 SRD on Open5e (`srd-2024` class data, including the class tables).

| Card | File ID | Checked values |
| --- | --- | --- |
| Rage | `rage` | Barbarian 1, no subclass. Bonus Action, not in Heavy armor. Uses by Barbarian level: 2, 3 at 3, 4 at 6, 5 at 12, 6 at 17; one back on a Short Rest, all on a Long Rest. Resistance to Bludgeoning, Piercing and Slashing damage. Rage Damage on Strength attacks: +2, +3 at 9, +4 at 16. Advantage on Strength checks and saving throws. No Concentration or spells. Lasts to the end of your next turn, extended by an attack roll, forcing a save or a Bonus Action, for up to 10 minutes; ends on donning Heavy armor or being Incapacitated. |
| Sneak Attack | `sneak-attack` | Rogue 1, no subclass. Once per turn, extra damage to one creature hit with an attack roll that has Advantage and uses a Finesse or Ranged weapon; the weapon's damage type. No Advantage needed if an ally who isn't Incapacitated is within 5 feet of the target and you don't have Disadvantage. 1d6, 2d6 at 3, 3d6 at 5, up to 10d6 at 19: +1d6 at every odd level. |
| Second Wind | `second-wind` | Fighter 1, no subclass. Bonus Action, regain Hit Points equal to 1d10 plus Fighter level. Uses: 2, 3 at 4, 4 at 10; one back on a Short Rest, all on a Long Rest. |
| Bardic Inspiration | `bardic-inspiration` | Bard 1, no subclass. Bonus Action, one other creature within 60 feet who can see or hear you gains the die; a creature has one at a time. Within the next hour, when it fails a D20 Test, it can roll the die and add it. d6, d8 at 5, d10 at 10, d12 at 15. Uses equal to Charisma modifier, at least one, all back on a Long Rest. |
| Uncanny Dodge | `uncanny-dodge` | Rogue 5, no subclass. Reaction when an attacker you can see hits you with an attack roll: halve the attack's damage against you, rounded down. |
| Improved Critical | `improved-critical` | Fighter 3, Champion. Attack rolls with weapons and Unarmed Strikes score a Critical Hit on a 19 or 20 on the d20. |

- **Font of Inspiration**: from Bard level 5, Bardic Inspiration also comes back on a Short Rest. That is a
  separate level 5 feature, so the Bardic Inspiration card doesn't include it, as the spec's edge cases say.
- **Fit**: on 2026-12-28, draft fronts and backs for Rage, Sneak Attack, Bardic Inspiration and Second Wind were
  printed as stand-in feats, with the By level line as a tip and on the back as a prerequisite, on A4 and
  Letter in standard and mini size. All fitted once Rage's and Sneak Attack's summaries were cut to about 140
  characters and Bardic Inspiration's footer to "60 ft, uses equal to CHA modifier, min 1, per Long Rest". Rage's
  full SRD text doesn't fit the back; an original summary of about 900 characters fills two thirds of it.

## 12. Test deck

- **Decision**: `decks/class-features.json`, blank, with the six cards. Filled results are tested with a
  character given in the test. The other decks don't change.
- **Rationale**: the saved positions in `tests/fixtures/step5-positions.json` depend on existing decks.
