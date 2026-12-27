# Feature Specification: Feat Cards

**Feature Branch**: `claude/sweet-wozniak-gwrt6z`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "feat cards"
Clarified with the user: supply only the six test cards, not all 17 feats in the SRD.

The generator prints weapon, spell and magic item cards. This feature adds a fourth card type, the **feat**,
for the feats a character gains from a background, a class or a level. A feat card uses the same front and
back layout, so a player who can read the other cards can read this one too. It also shows what matters for
a feat: its kind, who can take it, how often it can be used, and any roll it adds.

**In scope**: the feat card format and its checks, its front and back, its title bar colour and icon, rolls
that aren't attacks, damage, healing or saves, filled decks, six test cards with a deck that uses them, and
the README and product spec.

**Out of scope**: feat cards beyond the six test cards; class feature cards, which get their own
specification; changing the numbers on other cards to include a feat's bonus; checking whether a character
may take a feat; write-in spaces for a feat's choices; and boxes for crossing off uses. Page layout,
mirroring, card sizes and existing cards don't change.

**Constitution**: version 1.3.0 puts feat cards in scope and asks for a specification before they are built.
This is that specification.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print a feat card (Priority: P1)

A player takes a feat and adds its card to a deck. The front says what kind of feat it is, what it does and
when it applies. The back has the full rules and what a character needs before taking it.

**Why this priority**: this is the whole request. Most feats have no roll, so this story alone covers most of
them.

**Independent Test**: run a deck holding Archery, Grappler, Magic Initiate and Boon of the Night Spirit, and
compare each front and back with its card file and this spec.

**Acceptance Scenarios**:

1. **Given** Archery, which works all the time, **When** its front is drawn, **Then** the title bar says
   "Always on" with no action icon, the type line says "Fighting style feat", the rolls zone says "No roll of
   its own", and the text says to add 2 to attack rolls with ranged weapons.
2. **Given** Grappler, **When** its back is drawn, **Then** it shows the full rules, then "Level 4+, Strength
   or Dexterity 13+" under a "Prerequisite" heading, and the card ID in the footer.
3. **Given** Magic Initiate, which anyone can take, **When** its back is drawn, **Then** it has no
   "Prerequisite" heading, and the rules say that it can be taken more than once.
4. **Given** Boon of the Night Spirit, **When** its front is drawn, **Then** the title bar shows the bonus
   action icon and words.
5. **Given** a deck that mixes weapons, spells, magic items and feats, **When** it is printed, **Then** all of
   them print in deck order in the usual three PDFs, in standard or mini size.

---

### User Story 2 - See what to roll (Priority: P2)

Some feats add a roll of their own. Alert changes how the player rolls Initiative, and Boon of Fate has them
roll 2d4. The card names that roll and prints it where every other card has its rolls.

**Why this priority**: finding the right roll quickly is why the cards exist, but few feats have one.

**Independent Test**: print Alert and Boon of Fate in a blank deck and in a filled deck.

**Acceptance Scenarios**:

1. **Given** a blank deck, **When** Alert is drawn, **Then** it has one roll headed "Initiative", `d20 + ◯`,
   labelled "DEX + PROF".
2. **Given** a character with DEX +2 and proficiency +2, **When** the deck is filled, **Then** Alert's circle
   holds 4.
3. **Given** a blank or filled deck, **When** Boon of Fate is drawn, **Then** it has one roll headed "Bonus or
   penalty", `2d4` with no circle, labelled "just the dice". Its title bar says "No action", and its
   footer gives the 60 ft range and how often it can be used.
4. **Given** a filled deck whose only feats are Archery and Boon of Fate, **When** the character has no stats,
   **Then** the run succeeds, because neither card needs any.

---

### User Story 3 - Add your own feat (Priority: P3)

A player or DM writes a card file for another feat, homebrew or official, without changing any code. If they
make a mistake, the message says which file and field is wrong.

**Why this priority**: the test cards cover few of the feats a group will use, but they are useful first.

**Independent Test**: copy a test card, change it into a new feat and print it. Then make one mistake at a
time and check each message.

**Acceptance Scenarios**:

1. **Given** a new valid feat file, **When** a deck names it, **Then** it prints with no other change.
2. **Given** a category of "racial", **When** the deck is checked, **Then** the run fails, names the file and
   the field, lists the accepted categories and writes no PDF.
3. **Given** a feat that doesn't say whether it has a prerequisite, **When** the deck is checked, **Then** the
   run fails and says what to write if it has none.

---

### Edge Cases

- **A feat that changes another card's roll**: the feat card says what to add and to which roll. The other
  card doesn't change, even in a filled deck, so a filled Shortbow never includes Archery's +2. The README
  says so.
- **Several benefits**: the front sums up the main ones and the back has all of them.
- **Active and passive benefits together**: the title bar shows the action that the feat's main use takes, and
  the text covers the benefits that are always on.
- **Feats with a choice**, such as Magic Initiate's spells: the card lists the options. The player's choice
  belongs to the character, so it isn't in the card file, and players note it on their character sheet.
- **A feat taken twice**: the deck's quantity prints as many copies as needed.
- **Longer activation**: a feat that takes a minute or more shows that time in the title bar, with no action
  icon, as spells and magic items do.
- **Nothing for the footer**: a feat with no range and no limit on its use has an empty footer.
- **Long rules**: text that doesn't fit is an error, as on other cards. The card's author shortens it to an
  original summary.
- **Same ID in two card folders**: an error, as it is for the other types.
- **2014 feats**: the 2014 rules don't sort feats into these categories, so a 2014 feat uses the closest one.

## Requirements *(mandatory)*

### Functional Requirements

**Card format**

- **FR-001**: Users MUST be able to define a feat in its own card file and name it in a deck like any other
  card. A deck MUST be able to mix all four card types.
- **FR-002**: A feat MUST have the fields every card shares, plus a category and a prerequisite. It has no
  type line of its own to write, because the card builds that line from the category.
- **FR-003**: The category MUST be one of origin, general, fighting style or epic boon.
- **FR-004**: A feat MUST say in words what a character needs before taking it, or say that it needs nothing.
  A feat that says neither MUST be refused, so that a forgotten prerequisite is never left off the card.
- **FR-005**: A feat MUST say how it is used: an action, bonus action or reaction, a longer time in words, or
  none of these. A feat that leaves this out MUST be refused.
- **FR-006**: A feat MUST be able to give a range and, in short words, how often it can be used, such as "Once
  per turn". Both are optional.
- **FR-007**: A feat file MUST NOT hold values or choices that belong to a specific character.

**Rolls**

- **FR-008**: Feats MUST support every existing roll kind, with at most two rolls on a card.
- **FR-009**: Feats MUST also support a **named roll**: a heading that says what the roll is for, dice, and
  optionally what to add. With something to add, it MUST print the dice, a `+`, a circle and a label, like any
  other roll. Without, it MUST print the dice with no circle, labelled "just the dice". One
  d20 MUST print as `d20`, as on attack rolls. No other card type gains this roll kind.
- **FR-010**: On a feat, a DC or bonus that is the same for every character MUST print as a number with no
  circle, as on magic items, and its label MUST be "set by the feat". The same bonus MUST NOT be written both
  in the dice and as a fixed number.
- **FR-011**: A filled deck MUST fill a feat's circles by the existing rules. The proficiency bonus always
  counts on a feat. A deck MUST ask only for the character stats its cards use.
- **FR-012**: A feat MUST NOT change what any other card prints.

**Front**

- **FR-013**: Feats MUST use the front zones, type sizes and frame of the other cards, with nothing moved:

  | Zone | Feat shows |
  | --- | --- |
  | Title bar | Name; the action with its icon, or the longer time. With neither, "No action" if the feat says how often it can be used, or "Always on" if it doesn't |
  | Art | Picture or type icon, with no badges |
  | Type line | Feat icon and category: "Origin feat", "General feat", "Fighting style feat" or "Epic boon feat" |
  | Rolls | Up to two rolls, or "No roll of its own" |
  | Text | Summary, save result, tip |
  | Footer | Range, then how often it can be used, leaving out any it doesn't have |

- **FR-014**: The summary of each supplied feat that changes a roll on another card MUST name that roll and
  the change. A summary MUST NOT tell the player to add something that the card's own circle already includes.

**Back**

- **FR-015**: The rules back MUST show the full rules, then the prerequisite under the heading "Prerequisite",
  left out if there is none. The rules MUST say if a feat can be taken more than once. The footer MUST show
  the card ID.
- **FR-016**: Picture backs MUST work for feats as they do for other cards.

**Style**

- **FR-017**: Every feat MUST have a dark wine `#4A0F2A` title bar with white text, front and back. The
  category MUST be shown in words, not by colour.
- **FR-018**: There MUST be one new icon for feats, an original drawing that follows the existing icon rules
  and looks different from every other type line icon in black and white.
- **FR-019**: A feat with no usable picture MUST show the feat icon with "Feat" under it, with the existing
  warning.

**Checks and existing behaviour**

- **FR-020**: All existing checks MUST apply to feats: missing, unknown or wrong fields, unknown or duplicate
  IDs, edition, missing characters in the fonts, text overflow and art. Messages MUST name the file and field,
  or the card, zone and overflow in millimetres.
- **FR-021**: Weapon, spell and magic item card files MUST need no change, and decks without feats MUST print
  exactly as before.
- **FR-022**: Paper size, card size, flip, offset and backs order MUST work the same for feats.

**Supplied content**

- **FR-023**: The project MUST supply these six test cards for the 2024 rules, and a deck that uses them:

  | Card | 2024 values | What it proves |
  | --- | --- | --- |
  | Alert | Origin; no prerequisite; add proficiency to Initiative; swap Initiative with a willing ally | Named roll with a circle |
  | Magic Initiate | Origin; no prerequisite; two cantrips and one level 1 spell; can be taken more than once | Long rules, choices |
  | Grappler | General; level 4+, Strength or Dexterity 13+; +1 to Strength or Dexterity; three grappling benefits | Prerequisite, several benefits |
  | Archery | Fighting style; needs the Fighting Style feature; +2 to attack rolls with ranged weapons | Always on, changes another card's roll |
  | Boon of Fate | Epic boon; level 19+; 2d4 bonus or penalty to a d20 Test within 60 ft; once until you roll Initiative or finish a Short or Long Rest | Named roll with no circle, range, limited use |
  | Boon of the Night Spirit | Epic boon; level 19+; Invisible as a bonus action, and Resistance to all damage except Psychic and Radiant, while in Dim Light or Darkness | Bonus action with an always-on benefit |

- **FR-024**: This feature MUST NOT supply any other feat cards. The other 11 SRD feats can follow later as
  data only, with no code change.
- **FR-025**: Rules text MUST be SRD 5.2.1 text or an original summary, under the README's existing credit.
- **FR-026**: The README MUST explain feat cards, their icon, named rolls, that a feat doesn't change the
  numbers on other cards, and how to add one. The product spec MUST describe the new card type.

### Key Entities

- **Feat card**: one feat, with its category, prerequisite, activation, range, limit on use, rolls and rules.
  It holds nothing about a character.
- **Category**: origin, general, fighting style or epic boon. It decides the type line.
- **Prerequisite**: what a character needs before taking the feat, in words. The generator prints it and
  doesn't check it.
- **Named roll**: a roll with its own heading, such as "Initiative", that isn't an attack, damage, healing or
  a save.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supplied feat card prints front and back with no errors, on A4 and Letter and in standard
  and mini size.
- **SC-002**: On every supplied card, the category, prerequisite, activation, rolls, range and limit on use
  match the 2024 SRD.
- **SC-003**: Every circle on a feat card stands for a number that depends on the character.
- **SC-004**: Decks without feats give the same visible pages as before this feature.
- **SC-005**: Someone can add a new feat by copying a card file and changing its fields, with no other change,
  in under 10 minutes.
- **SC-006**: Someone new to the game, given a printed feat card, can say within 10 seconds when the feat
  applies and what it adds or what to roll. Until someone tries this on paper, it is reported as not done.
- **SC-007**: White title bar text has a contrast ratio of at least 4.5:1 on the feat colour, and in greyscale
  a feat can be told from every other card type by its icon and words alone.

## Assumptions

- **Same layout**: feats share the front template, because the constitution requires each kind of information
  to stay in the same place.
- **Prerequisite on the back**: it matters when choosing a feat, not during play, so it doesn't take up space
  on the front.
- **"No roll of its own"**: the other cards say "No roll needed", which would be confusing on a feat such as
  Archery, whose whole effect is on a roll.
- **"No action"**: a feat such as Boon of Fate takes no action but runs out until a rest, so "Always on" would
  contradict its footer.
- **Named rolls only on feats**: no supplied card of another type needs one.
- **Other cards stay as they are**: adding a feat's bonus to other cards would need the deck to know the
  character's feats and which cards each one affects. That is a separate feature.
- **One colour for all feats**: dark wine is well apart from the ten title bar colours in use, and the
  category is a word on the type line.
- **Any edition**: feats follow the existing edition rule, and supplied cards use 2024.
- **Source of the values**: all six test cards were checked against the SRD 5.2 data on Open5e on 2026-12-27.
- **Art is optional**: the type icon covers cards with no picture, as it does now.

## Dependencies

- The project constitution v1.3.0, `docs/product-spec.md` and features 001 to 008.
- **Physical test print**: this feature doesn't change page geometry, but the print tests from features 001
  and 007 are still not done. No cards are printed for use until the test for their size passes.
