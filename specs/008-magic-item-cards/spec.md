# Feature Specification: Magic Item Cards

**Feature Branch**: `claude/stoic-einstein-1carke`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "magic items cards"
Clarified with the user: supply only the six test cards, not a larger set from the SRD.

The generator prints weapon and spell cards. This feature adds a third card type, the **magic item**, for
potions, wands, staffs, rings, cloaks, magic weapons and the like. A magic item card uses the same front
and back layout, so a player who can read a weapon or spell card can read this one too. It also shows what
only magic items have: rarity, attunement, charges, and numbers set by the item instead of by the
character.

**In scope**: the magic item card format and its checks, its front and back, its title bar colour and
icons, rolls whose number is set by the item, magic weapons, filled decks, six test cards with a deck that
uses them, and the README and product spec.

**Out of scope**: magic item cards beyond the six test cards; features, conditions and monsters; nonmagical gear; boxes for crossing off charges;
checking how many items a character is attuned to; and hiding a curse or an unidentified item's
properties from the player. Page layout, mirroring, card sizes and existing cards don't change.

**Constitution**: the constitution leaves magic items out "until a later specification adds them". This is
that specification.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print a magic item card (Priority: P1)

A player finds a wand. They add its card to a deck and print it. The front says what the item is, how
rare it is, whether it needs attunement, what to do to use it and what to roll. The back has the full
rules.

**Why this priority**: this is the whole request. Without it the feature delivers nothing.

**Independent Test**: run a deck holding Wand of Fireballs, Potion of Healing, Cloak of Protection and Bag
of Holding, and compare each front and back with its card file and this spec.

**Acceptance Scenarios**:

1. **Given** Wand of Fireballs, **When** its front is drawn, **Then** it shows the name, the action it
   takes, "Wand, rare", an attunement badge, a DEX save of `DC 15` with no circle, 8d6 fire damage, and
   its range and 7 charges in the footer.
2. **Given** Wand of Fireballs, **When** its back is drawn, **Then** it shows the full rules, that it must
   be attuned by a spellcaster, how it regains charges, and the card ID.
3. **Given** Potion of Healing, **When** its front is drawn, **Then** it shows the bonus action icon and
   words, a healing roll of `2d4 + 2` with no circle, and that it has one use.
4. **Given** Cloak of Protection, which works without being activated, **When** its front is drawn,
   **Then** the title bar says "Always on" with no action icon, and the rolls zone says "No roll needed".
5. **Given** Bag of Holding, which needs no attunement, **When** its front is drawn, **Then** it has no
   attunement badge.
6. **Given** a deck that mixes weapons, spells and magic items, **When** it is printed, **Then** all of
   them print in deck order in the usual three PDFs, in standard or mini size.

---

### User Story 2 - Print a magic weapon (Priority: P2)

A player owns a +1 Longsword. Its card has the to-hit and damage circles of a normal longsword, with the
magic bonus already in the label, so they add up the right number.

**Why this priority**: magic weapons are among the most common magic items, but the card type is useful
without them.

**Independent Test**: print +1 Longsword beside Longsword in a blank deck and in two filled decks, one
where the character is proficient with longswords and one where they aren't.

**Acceptance Scenarios**:

1. **Given** a blank deck, **When** +1 Longsword is drawn, **Then** its rolls are `d20 + ◯` labelled
   "STR + PROF + 1" and `1d8 + ◯` slashing labelled "STR + 1", and its two-handed damage is in the text.
2. **Given** a character with STR +3 and proficiency +2 who is proficient with `longsword`, **When** the
   deck is filled, **Then** the circles hold 6 and 4.
3. **Given** the same character without longsword proficiency, **When** the deck is filled, **Then** the
   to-hit circle holds 4 and its label is "STR + 1, not proficient".
4. **Given** +1 Longsword, **When** its back is drawn, **Then** the longsword's mastery is under "Only if
   you have Weapon Mastery", as on the Longsword card.

---

### User Story 3 - Use the character's own spell numbers (Priority: P2)

Some items, such as Staff of Fire, use the holder's spell save DC. The card has a circle for it, and a
filled deck prints the character's number.

**Why this priority**: without it these items would show a wrong number or none.

**Independent Test**: print Staff of Fire blank and filled, beside Wand of Fireballs, whose DC never
changes.

**Acceptance Scenarios**:

1. **Given** a blank deck, **When** Staff of Fire is drawn, **Then** its save is `DC ◯`, labelled
   "8 + PROF + SPELL".
2. **Given** a character with INT +3 as their spellcasting ability and proficiency +2, **When** the deck is
   filled, **Then** Staff of Fire's circle holds 13 and Wand of Fireballs still prints `DC 15`.
3. **Given** a filled deck whose only cards are Wand of Fireballs and Potion of Healing, **When** the
   character has no stats, **Then** the run succeeds, because neither card needs any.

---

### User Story 4 - Add your own magic item (Priority: P3)

A player or DM writes a card file for another item, homebrew or official, without changing any code. If
they make a mistake, the message says which file and field is wrong.

**Why this priority**: no supplied set covers every campaign, but the supplied cards are useful first.

**Independent Test**: copy a test card, change it into a new item and print it; then make one mistake at a
time and check each message.

**Acceptance Scenarios**:

1. **Given** a new valid magic item file, **When** a deck names it, **Then** it prints with no other
   change.
2. **Given** a rarity of "epic", **When** the deck is checked, **Then** the run fails, names the file and
   the field, lists the accepted rarities and writes no PDF.
3. **Given** a magic weapon based on a weapon that has no card, **When** the deck is checked, **Then** the
   run fails and names the file, the field and the missing weapon.

---

### Edge Cases

- **Long rules**: some items have far more text than a back can hold. Text that doesn't fit is an error, as
  on other cards. The card's author shortens it to an original summary.
- **Several versions of one item**: an item whose rarity varies, such as a +1, +2 or +3 weapon, has one
  card for each version, each with one rarity.
- **More than two rolls**: an item with several powers shows at most two rolls on the front. The rest are
  in the text or on the back.
- **Longer activation**: an item that takes a minute or more to use shows that time in the title bar, with
  no action icon, as spells do.
- **Attunement limited to some characters**: the badge only says that attunement is needed. The back says
  who can attune.
- **Nothing for the footer**: an item with no range, duration, charges or use limit has an empty footer.
- **Same ID in two card folders**: an error, as it is for weapons and spells today.
- **Cursed items**: the card prints the full rules, including the curse.
- **Magic ammunition, armor and shields**: these are magic items with no base weapon.

## Requirements *(mandatory)*

### Functional Requirements

**Card format**

- **FR-001**: Users MUST be able to define a magic item in its own card file and name it in a deck like any
  other card. A deck MUST be able to mix all three card types.
- **FR-002**: A magic item MUST have the fields every card shares, plus a category and a rarity. It has no type
  line of its own to write, because the card builds that line from the category and rarity (FR-018).
- **FR-003**: The category MUST be one of armor, potion, ring, rod, scroll, staff, wand, weapon or wondrous
  item.
- **FR-004**: The rarity MUST be one of common, uncommon, rare, very rare, legendary or artifact.
- **FR-005**: A magic item MUST be able to say whether it needs attunement and, optionally, who can attune
  to it.
- **FR-006**: A magic item MUST be able to say how it is activated: an action, bonus action or reaction, a
  longer time in words, or always on. An item that says none of these MUST be refused, so that a forgotten
  field never prints as "Always on".
- **FR-007**: A magic item MUST be able to give a range, a duration, and either a number of charges with how
  they come back or a single use. Each is optional.
- **FR-008**: A magic item file MUST NOT hold values that belong to a specific character.

**Rolls**

- **FR-009**: Magic items MUST support every existing roll kind, with at most two rolls on a card.
- **FR-010**: On a magic item, a save DC, or a bonus to an attack, damage or healing roll, that is the same for every
  character MUST print as a number after the usual `DC` or `+`, with no circle, in blank and filled decks
  alike. Its label MUST say that the item sets the number. A bonus MUST NOT be
  written both in the dice and as a fixed number, because the card would add it twice.
- **FR-011**: A number that depends on the character MUST keep its circle and label, and MUST be filled in
  from the deck's character by the existing rules.
- **FR-012**: A filled deck MUST ask only for the character stats its cards use.

**Magic weapons**

- **FR-013**: A magic item of category weapon MUST name the ordinary weapon it is based on, and that weapon
  MUST have a card. Magic ammunition is the exception: it names none, and its file MUST
  say that it is ammunition. No other category can name one.
- **FR-014**: A magic weapon MUST show its range, properties, two-handed damage and mastery in the same
  places and words as a weapon card.
- **FR-015**: A magic bonus MUST be part of the to-hit and damage formulas, and so appear in their labels.
- **FR-016**: In a filled deck, a magic weapon MUST count as proficient when its base weapon is in the
  character's list of proficient weapons. On magic items with no base weapon, proficiency always counts.

**Front**

- **FR-017**: Magic items MUST use the front zones, type sizes and frame of the other cards, with nothing
  moved:

  | Zone | Magic item shows |
  | --- | --- |
  | Title bar | Name; the action with its icon, the longer time, or "Always on" |
  | Art | Picture or type icon, plus an attunement badge if needed |
  | Type line | Magic item icon, category and rarity, such as "Wand, rare" |
  | Rolls | Up to two rolls, or "No roll needed" |
  | Text | Summary, save result, magic weapon properties and two-handed damage, tip |
  | Footer | Range, duration, then charges or "One use", leaving out any it doesn't have |

- **FR-018**: The category and rarity printed on the card MUST always match its category and rarity fields.

**Back**

- **FR-019**: The rules back MUST show the full rules, then who can attune if attunement is needed, then the
  charges and how they come back, then a magic weapon's mastery under its existing heading, leaving out any
  part that doesn't apply. The footer MUST show the card ID.
- **FR-020**: Picture backs MUST work for magic items as they do for other cards.

**Style**

- **FR-021**: Every magic item MUST have a midnight blue `#1F2A44` title bar with white text, front and
  back. Rarity MUST be shown in words, not by colour.
- **FR-022**: There MUST be one new icon for magic items and one for attunement, both original drawings that
  follow the existing icon rules and look different from the others in their groups in black and white.
- **FR-023**: A magic item with no usable picture MUST show the magic item icon with "Magic item" under it,
  with the existing warning.

**Checks and existing behaviour**

- **FR-024**: All existing checks MUST apply to magic items: missing, unknown or wrong fields, unknown or
  duplicate IDs, edition, missing characters in the fonts, text overflow and art. Messages MUST name the
  file and field, or the card, zone and overflow in millimetres.
- **FR-025**: Weapon and spell card files MUST need no change, and decks of only those cards MUST print
  exactly as before.
- **FR-026**: Paper size, card size, flip, offset and backs order MUST work the same for magic items.

**Supplied content**

- **FR-027**: The project MUST supply these six test cards for the 2024 rules, and a deck that uses them:

  | Card | 2024 values | What it proves |
  | --- | --- | --- |
  | Potion of Healing | Potion, common; bonus action; heals 2d4 + 2; one use | Healing with no circle |
  | Wand of Fireballs | Wand, rare; attunement by a spellcaster; DC 15 DEX save, 8d6 fire; 7 charges, regains 1d6 + 1 at dawn | DC set by the item, charges |
  | Staff of Fire | Staff, very rare; attunement by a druid, sorcerer, warlock or wizard; holder's spell save DC; 10 charges, regains 1d6 + 4 at dawn | DC circle, several powers |
  | Cloak of Protection | Wondrous item, uncommon; attunement; +1 to AC and saving throws | Always on, no roll |
  | Bag of Holding | Wondrous item, uncommon; no attunement; holds up to 500 lb and 64 cubic feet | No badge, long rules |
  | +1 Longsword | Weapon, uncommon; no attunement; +1 to hit and damage | Magic weapon, proficiency |

- **FR-028**: This feature MUST NOT supply any other magic item cards. A larger set can follow later as data
  only, with no code change.
- **FR-029**: Rules text MUST be SRD 5.2.1 text or an original summary, under the README's existing credit.
- **FR-030**: The README MUST explain magic item cards, their icons, numbers set by the item, and how to add
  one. The product spec MUST describe the new card type.

### Key Entities

- **Magic item card**: one version of one magic item, with its category, rarity, attunement, activation,
  range, duration, uses, rolls and rules. It holds nothing about a character.
- **Attunement**: whether an item needs it, and who can attune if that is limited.
- **Uses**: a number of charges with how they come back, or a single use.
- **Base weapon**: the ordinary weapon that a magic weapon is a version of. It decides proficiency.
- **Number set by the item**: a DC, or a bonus to an attack, damage or healing roll, that is the same for every
  character, so it is printed instead of leaving a circle.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supplied magic item card prints front and back with no errors, on A4 and Letter and in
  standard and mini size.
- **SC-002**: On every supplied card, category, rarity, attunement, activation, rolls and charges match the
  2024 SRD.
- **SC-003**: Every circle on a magic item card stands for a number that depends on the character, and every
  number set by the item is printed.
- **SC-004**: Decks of only weapons and spells give the same visible pages as before this feature.
- **SC-005**: Someone can add a new magic item by copying a card file and changing its fields, with no other
  change, in under 10 minutes.
- **SC-006**: Someone new to the game, given a printed magic item card, can say within 10 seconds what kind
  of item it is, how rare it is, whether it needs attunement and what to roll. Until someone tries this on
  paper, it is reported as not done.
- **SC-007**: White title bar text has a contrast ratio of at least 4.5:1 on the magic item colour, and in
  greyscale a magic item can be told from a weapon and a spell by its icon and words alone.

## Assumptions

- **Same layout**: magic items share the front template, because the constitution requires each kind of
  information to stay in the same place.
- **One colour for all magic items**: colouring by rarity would put green, blue and purple bars beside spell
  schools that already use those colours. Rarity is a word on the type line instead.
- **Rarity on the type line**: that line already says what kind of weapon or spell a card is.
- **Printed numbers, not circles**: a circle tells the player to work something out. A DC 15 wand needs no
  working out, so its card just says so.
- **A magic weapon is a magic item**: it keeps the weapon rolls and wording, but its colour and icon say
  that it is magic.
- **Charges are printed as a number**: players track them on their character sheet.
- **Any edition**: magic items follow the existing edition rule, and supplied cards use 2024.
- **Source of the values**: all six test cards were checked against the SRD 5.2 data on Open5e on 2026-12-27.
- **Art is optional**: the type icon covers cards with no picture, as it does now.

## Dependencies

- The project constitution v1.2.1, `docs/product-spec.md` and features 001 to 007.
- The constitution's version 1 scope line still lists magic items as out of scope until a specification adds
  them. That allows this feature, but the line will be out of date once it ships. Changing it needs the
  project owner's approval.
- **Physical test print**: this feature doesn't change page geometry, but the print tests from features 001
  and 007 are still not done. No cards are printed for use until the test for their size passes.
