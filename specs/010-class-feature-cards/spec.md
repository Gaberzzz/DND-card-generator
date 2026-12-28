# Feature Specification: Class Feature Cards

**Feature Branch**: `claude/tender-faraday-46rn04`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "class features card"
Clarified with the user: supply only six test cards, not every SRD class feature. Decks gain class levels,
a new class level term fills circles, and dice or uses that grow with level print as a short by-level line.

The generator prints weapon, spell, magic item and feat cards. This feature adds a fifth card type, the
**class feature**, for what a character gains from a class or subclass as they level up, such as a
Barbarian's Rage or a Rogue's Sneak Attack. A class feature card uses the same front and back layout as the
other cards, so a player who can read them can read this one too. It also shows what matters for a class
feature: its class, the level it comes at, how often it can be used, any roll it adds, and how it grows with
level.

**In scope**: the class feature card format and its checks; its front and back; its title bar colour and
icon; class levels in a deck's character and a class level term for circles; the by-level line; filled
decks; six test cards with a deck that uses them; and the README and product spec.

**Out of scope**: class feature cards beyond the six test cards; picking dice or uses for the character's
level in a filled deck; working out proficiency from level; checking whether a character has a feature;
classes outside the SRD; boxes for crossing off uses; and changing the numbers on other cards to include a
feature's bonus. Page layout, mirroring, card sizes and existing cards don't change.

**Constitution**: version 1.3.0 puts class feature cards in scope and asks for a specification before they
are built. This is that specification.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print a class feature card (Priority: P1)

A player reaches a new level and adds the features they gained to their deck. The front says which class the
feature is from and at what level, what it does, what action it takes and how often it can be used. The back
has the full rules.

**Why this priority**: this is the whole request. Many class features have no roll, so this story alone covers
a lot of them.

**Independent Test**: run a deck holding Rage, Uncanny Dodge and Improved Critical, and compare each front and
back with its card file and this spec.

**Acceptance Scenarios**:

1. **Given** Rage, **When** its front is drawn, **Then** the type line says "Level 1 Barbarian" with the bonus
   action icon and words, the rolls zone says "No roll of its own", the text sums up its benefits and gives a
   by-level line for its damage bonus and uses, and the footer says how often it can be used.
2. **Given** Uncanny Dodge, **When** its front is drawn, **Then** the type line says "Level 5 Rogue" with the
   reaction icon and words.
3. **Given** Improved Critical, a Champion feature that works all the time, **When** its front is drawn,
   **Then** the type line says "Level 3 Fighter, Champion" and "Always on" with no action icon, and the text
   says that weapon attacks and Unarmed Strikes score a Critical Hit on a 19 or 20.
4. **Given** any class feature, **When** its back is drawn, **Then** it shows the full rules, then the by-level
   line under a "By level" heading if the card has one, and the card ID in the footer.
5. **Given** a deck that mixes weapons, spells, magic items, feats and class features, **When** it is printed,
   **Then** all of them print in deck order in the usual three PDFs, in standard or mini size.

---

### User Story 2 - See what to roll at your level (Priority: P2)

Some class features add a roll. Second Wind heals 1d10 plus the Fighter's level, and Sneak Attack adds dice
that grow as the Rogue levels up. The card prints the roll where every other card has its rolls, fills in the
class level in a filled deck, and says how the dice grow.

**Why this priority**: finding the right roll quickly is why the cards exist, and class features are where a
character's level first changes what goes in a circle.

**Independent Test**: print Second Wind, Sneak Attack and Bardic Inspiration in a blank deck and in a filled
deck for a Fighter 3 / Rogue 2 and for a Bard 5.

**Acceptance Scenarios**:

1. **Given** a blank deck, **When** Second Wind is drawn, **Then** it has one healing roll, `1d10 + ◯`,
   labelled "FIGHTER LEVEL", and its type line shows the bonus action.
2. **Given** a filled deck whose character is a Fighter 3, **When** Second Wind is drawn, **Then** its circle
   holds 3.
3. **Given** a blank or filled deck, **When** Sneak Attack is drawn, **Then** it has one roll headed "Extra
   damage", `1d6` with no circle, labelled "just the dice"; its text has the by-level line "+1d6 at every odd
   Rogue level: 2d6 at 3, 3d6 at 5 … 10d6 at 19"; its type line says "No action"; and its footer says "Once
   per turn".
4. **Given** Bardic Inspiration, **When** its front is drawn, **Then** it has one roll headed "Inspiration
   die", `1d6` with no circle; its by-level line gives d8 at level 5, d10 at 10 and d12 at 15; and its footer
   gives the 60 ft range and the uses.
5. **Given** a filled deck with Second Wind whose character has no Fighter level, **When** the deck is
   checked, **Then** the run fails, names the card and says which class level is missing, and writes no PDF.
6. **Given** a filled deck whose only class features are Rage, Uncanny Dodge and Improved Critical, **When**
   the character has no stats, **Then** the run succeeds, because none of these cards needs any.

---

### User Story 3 - Add your own class feature (Priority: P3)

A player or DM writes a card file for another class feature from the SRD, without changing any code. If they
make a mistake, the message says which file and field is wrong.

**Why this priority**: the test cards cover few of the features a party will use, but they are useful first.

**Independent Test**: copy a test card, change it into another SRD class feature and print it. Then make one
mistake at a time and check each message.

**Acceptance Scenarios**:

1. **Given** a new valid class feature file, **When** a deck names it, **Then** it prints with no other change.
2. **Given** a class of "artificer", **When** the deck is checked, **Then** the run fails, names the file and
   the field, lists the accepted classes and writes no PDF.
3. **Given** a level of 21, **When** the deck is checked, **Then** the run fails and says that the level must
   be from 1 to 20.
4. **Given** a weapon, spell, magic item or feat whose formula uses the class level term, **When** the deck is
   checked, **Then** the run fails and says that only class features can use it.
5. **Given** a deck whose character's class levels add up to more than 20, **When** the deck is checked,
   **Then** the run fails and names the field.

---

### Edge Cases

- **Multiclass characters**: the class level term means the level in the card's own class, so a Fighter 3 /
  Rogue 2 gets 3 on Second Wind. A deck can list levels in several classes.
- **Dice or uses that grow with level**: the card prints the level 1 dice, or the dice at the level it comes
  at, and the by-level line says how they grow. A filled deck doesn't change the dice, so a level 5 Rogue
  reads the by-level line to roll 3d6. The README says so.
- **Uses that depend on an ability**: a feature such as Bardic Inspiration, with uses equal to a modifier,
  says so in words in its footer. No circle is printed there.
- **A feature that changes another card's roll**: the class feature card says what changes and on which roll.
  The other card doesn't change, even in a filled deck, so a filled Longsword never includes Rage's damage
  bonus.
- **Several benefits**: the front sums up the main ones and the back has all of them.
- **Active and passive benefits together**: the type line shows the action the feature's main use takes, and
  the text covers the benefits that are always on.
- **A feature that later levels improve**: an improvement gained at a higher level, such as Font of
  Inspiration, gets its own card. The by-level line covers only numbers that grow, not new benefits.
- **Feature choices**, such as a Fighting Style: the card lists the options or says where to find them. The
  player's choice belongs to the character, so it isn't in the card file.
- **Longer activation**: a feature that takes a minute or more shows that time on the type line, with no
  action icon, as spells, magic items and feats do.
- **Nothing for the footer**: a feature with no range and no limit on its use has an empty footer.
- **Long rules**: text that doesn't fit is an error, as on other cards. The card's author shortens it to an
  original summary.
- **Same ID in two card folders**: an error, as it is for the other types. Features that share a name across
  classes, such as Unarmored Defense, need different IDs.
- **Blank decks**: class levels are only needed for a filled deck. A blank deck prints every class level
  circle empty, with its label.
- **2014 class features**: they follow the existing edition rule and use the same fields.

## Requirements *(mandatory)*

### Functional Requirements

**Card format**

- **FR-001**: Users MUST be able to define a class feature in its own card file and name it in a deck like
  any other card. A deck MUST be able to mix all five card types.
- **FR-002**: A class feature MUST have the fields every card shares, plus a class, a subclass and the level
  it comes at. It has no type line of its own to write, because the card builds that line from these.
- **FR-003**: The class MUST be one of the twelve SRD classes: barbarian, bard, cleric, druid, fighter, monk,
  paladin, ranger, rogue, sorcerer, warlock or wizard.
- **FR-004**: The subclass MUST be a name in words, or say that the feature belongs to the class itself. A
  card that says neither MUST be refused, so that a subclass is never left off by mistake.
- **FR-005**: The level MUST be a whole number from 1 to 20.
- **FR-006**: A class feature MUST say how it is used: an action, bonus action or reaction, a longer time in
  words, or none of these. A card that leaves this out MUST be refused.
- **FR-007**: A class feature MUST be able to give a range, how often it can be used in short words, such as
  "2 per Long Rest", and a by-level line in short words. All three are optional.
- **FR-008**: A class feature file MUST NOT hold values or choices that belong to a specific character.

**Class levels and rolls**

- **FR-009**: A deck's character MUST be able to list a level from 1 to 20 in each of one or more classes. The
  levels MUST add up to no more than 20. Only the twelve SRD classes are accepted.
- **FR-010**: There MUST be a new formula term for the character's level in the card's own class. Only class
  feature cards MAY use it. Its label MUST name the class, such as "FIGHTER LEVEL".
- **FR-011**: Class features MUST support every existing roll kind, including the named roll that feats use,
  with at most two rolls on a card.
- **FR-012**: On a class feature, a DC or bonus that is the same for every character MUST print as a number
  with no circle, as on magic items and feats, and its label MUST be "set by the feature". The same bonus MUST
  NOT be written both in the dice and as a fixed number.
- **FR-013**: A filled deck MUST fill a class feature's circles by the existing rules, with the class level
  term taken from the character's level in the card's class. The proficiency bonus always counts on a class
  feature. A deck MUST ask only for the character stats and class levels its cards use, and a missing one MUST
  be an error that names the card and what is missing.
- **FR-014**: A filled deck MUST NOT change a card's dice, uses or by-level line.
- **FR-015**: A class feature MUST NOT change what any other card prints.

**Front**

- **FR-016**: Class features MUST use the front zones, type sizes and frame of the other cards, with nothing
  moved:

  | Zone | Class feature shows |
  | --- | --- |
  | Title bar | Name |
  | Art | Picture or type icon, with no badges |
  | Type line | Class feature icon, the level and class, such as "Level 1 Barbarian", with ", Champion" after it for a subclass feature. On the right, the action with its icon, or the longer time. With neither, "No action" if the feature says how often it can be used, or "Always on" if it doesn't |
  | Rolls | Up to two rolls, or "No roll of its own" |
  | Text | Summary, save result, the by-level line after "By level:", tip |
  | Footer | Range, then how often it can be used, leaving out any it doesn't have |

- **FR-017**: The summary of each supplied feature that changes a roll on another card MUST name that roll and
  the change. A summary MUST NOT tell the player to add something that the card's own circle already includes.

**Back**

- **FR-018**: The rules back MUST show the full rules, then the by-level line under the heading "By level",
  left out if there is none. The footer MUST show the card ID.
- **FR-019**: Picture backs MUST work for class features as they do for other cards.

**Style**

- **FR-020**: Every class feature MUST have a dark emerald `#0F5546` title bar with white text, front and
  back. The class MUST be shown in words, not by colour.
- **FR-021**: There MUST be one new icon for class features, an original drawing that follows the existing
  icon rules and looks different from every other type line icon in black and white.
- **FR-022**: A class feature with no usable picture MUST show its icon with "Class feature" under it, with
  the existing warning.

**Checks and existing behaviour**

- **FR-023**: All existing checks MUST apply to class features: missing, unknown or wrong fields, unknown or
  duplicate IDs, edition, missing characters in the fonts, text overflow and art. Messages MUST name the file
  and field, or the card, zone and overflow in millimetres.
- **FR-024**: Weapon, spell, magic item and feat card files MUST need no change, and decks without class
  features MUST print exactly as before. Existing decks MUST stay valid without class levels.
- **FR-025**: Paper size, card size, flip, offset and backs order MUST work the same for class features.

**Supplied content**

- **FR-026**: The project MUST supply these six test cards for the 2024 rules, and a deck that uses them:

  | Card | 2024 values | What it proves |
  | --- | --- | --- |
  | Rage | Barbarian 1; bonus action; Resistance to Bludgeoning, Piercing and Slashing damage, Advantage on Strength checks and saves, +2 Rage damage (+3 at 9, +4 at 16); 2 uses (3 at 3, 4 at 6, 5 at 12, 6 at 17), one back on a Short Rest, all on a Long Rest | No roll of its own, uses, a by-level line, long rules |
  | Sneak Attack | Rogue 1; no action; once per turn, 1d6 extra damage with a Finesse or Ranged weapon when you have Advantage or an ally is next to the target; +1d6 at every odd Rogue level | Named roll with no circle, dice that grow with level, "No action" |
  | Second Wind | Fighter 1; bonus action; heal 1d10 + Fighter level; 2 uses (3 at 4, 4 at 10), one back on a Short Rest, all on a Long Rest | Class level circle |
  | Bardic Inspiration | Bard 1; bonus action; 60 ft; give a creature a d6 (d8 at 5, d10 at 10, d12 at 15) to add to a failed d20 Test; uses equal to the Charisma modifier, at least 1, all back on a Long Rest | Range, a growing die, uses that depend on an ability |
  | Uncanny Dodge | Rogue 5; reaction when an attacker you can see hits you; halve the attack's damage | Reaction, a level above 1, no roll |
  | Improved Critical | Fighter 3, Champion; weapon attacks and Unarmed Strikes score a Critical Hit on a 19 or 20 | Subclass, always on, changes another card's roll |

- **FR-027**: This feature MUST NOT supply any other class feature cards. Others can follow later as data
  only, with no code change.
- **FR-028**: Rules text MUST be SRD 5.2.1 text or an original summary, under the README's existing credit.
- **FR-029**: The README MUST explain class feature cards, their icon, class levels in a deck, the class level
  term, the by-level line, that a filled deck doesn't change dice or uses, that a feature doesn't change the
  numbers on other cards, and how to add one. The product spec MUST describe the new card type, the class
  levels and the new term.

### Key Entities

- **Class feature card**: one feature of a class or subclass, with its class, subclass, level, activation,
  range, limit on use, by-level line, rolls and rules. It holds nothing about a character.
- **Class**: one of the twelve SRD classes. With the level and subclass, it decides the type line.
- **Class levels**: part of a deck's character, the character's level in each of their classes. They fill
  class level circles in a filled deck.
- **Class level term**: a formula term for the character's level in the card's own class, used only on class
  feature cards.
- **By-level line**: short words saying how a feature's dice, bonus or uses grow with level, printed on the
  front and back.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supplied class feature card prints front and back with no errors, on A4 and Letter and in
  standard and mini size.
- **SC-002**: On every supplied card, the class, subclass, level, activation, rolls, range, uses and by-level
  line match the 2024 SRD.
- **SC-003**: Every circle on a class feature card stands for a number that depends on the character, and in a
  filled deck each one holds the right total for the character's stats and class levels.
- **SC-004**: Decks without class features give the same visible pages as before this feature.
- **SC-005**: Someone can add a new class feature by copying a card file and changing its fields, with no
  other change, in under 10 minutes.
- **SC-006**: Someone new to the game, given a printed class feature card and their class level, can say
  within 10 seconds what the feature does and what to roll at their level. Until someone tries this on paper,
  it is reported as not done.
- **SC-007**: White title bar text has a contrast ratio of at least 4.5:1 on the class feature colour, and in
  greyscale a class feature can be told from every other card type by its icon and words alone.

## Assumptions

- **Same layout**: class features share the front template, because the constitution requires each kind of
  information to stay in the same place.
- **Level and class on the type line**: they say where the feature comes from in the same place a spell
  gives its level and school.
- **By-level line on both sides**: a player needs it at the table to roll the right dice, so it is on the
  front, and the back repeats it next to the full rules. Cantrips already print their scaling as words.
- **Filled decks keep the printed dice**: picking dice and uses by level would need a table per card and is
  left out, as the user chose. A filled deck fills circles only.
- **Uses in words**: uses that depend on a modifier, such as Bardic Inspiration's, are printed as a rule in
  words, not as a character's number, like Archery's "+2 to ranged attack rolls". Filling them in can be a
  later feature.
- **Proficiency stays separate**: the deck already gives proficiency, so it isn't worked out from level.
- **SRD classes only**: a fixed list catches spelling mistakes that would leave a class level circle empty.
  Homebrew classes can be a later change.
- **"No roll of its own" and "No action"**: these follow the feat card, because the same cases come up.
- **Named rolls on class features**: Sneak Attack's and Bardic Inspiration's dice aren't attacks, damage with
  one damage type, healing or saves, so they use the feat's named roll.
- **One colour for all class features**: a character usually has one or two classes, so a colour per class
  would add little and is hard to keep apart from the eleven title bar colours in use. Dark emerald is well
  apart from them, and the class is a word on the type line.
- **Any edition**: class features follow the existing edition rule, and supplied cards use 2024.
- **Source of the values**: the six test cards are to be checked against SRD 5.2.1 during planning.
- **Art is optional**: the type icon covers cards with no picture, as it does now.

## Dependencies

- The project constitution v1.3.0, `docs/product-spec.md` and features 001 to 009, including the named roll
  from `009-feat-cards`.
- **Physical test print**: this feature doesn't change page geometry, but the print tests from features 001
  and 007 are still not done. No cards are printed for use until the test for their size passes.
