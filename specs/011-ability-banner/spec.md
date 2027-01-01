# Feature Specification: Ability Banner

**Feature Branch**: `claude/optimistic-euler-i5zhit`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "feature spec for the ability banner"
It follows the user's earlier request for "a way to differentiate active and passive abilities and also
conditional abilities", and a mockup of six class feature cards.

Players can't easily tell which cards they choose to use, which ones wait for something to happen and which ones
work by themselves. This feature adds an **ability banner** under the art on every card front. It says which
of the three kinds the card is, what action it takes, and when it applies.

| Kind | The player's question | Banner | Example |
| --- | --- | --- | --- |
| **Active** | What can I do on my turn? | Solid dark | Bonus action |
| **Triggered** | What should I watch for? | Dark tag, then white | Trigger: when your attack hits |
| **Passive** | What is already counted? | Outline only | Passive: while you wear no armor |

"Conditional" covers two different things. An ability that waits for a moment is triggered, and its condition
says *when*. An ability that works by itself as long as something is true is passive, and its condition says
*while*.

**In scope**: the banner on all five card types; the ability kind and condition in card files, and their checks;
two new icons; a shorter art zone; updating the supplied cards that need a kind or condition; and the README and
product spec.

**Out of scope**: labelling several abilities on one card; using the empty rolls zone for a card's main effect;
boxes for crossing off uses; naming which cards a passive changes; new card art; sorting decks by kind; and any
change to rules backs, page layout, mirroring or card sizes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tell the three kinds apart (Priority: P1)

A player looks through their cards during a fight. The banner tells them which cards they can use on their turn,
which ones to watch for and which ones need no decision, without reading the small text.

**Why this priority**: this is the whole request.

**Independent Test**: print Flurry of Blows, Uncanny Dodge, Sneak Attack, Reckless Attack, the Monk's Unarmored
Defense and Improved Critical in colour and in greyscale, and compare each banner with this spec.

**Acceptance Scenarios**:

1. **Given** Second Wind, **When** its front is drawn, **Then** it has a solid dark banner with the bonus action
   icon and "Bonus action", and nothing after it.
2. **Given** Sneak Attack, **When** its front is drawn, **Then** it has a triggered banner with the trigger icon,
   "Trigger" and "when your attack hits".
3. **Given** Improved Critical, **When** its front is drawn, **Then** it has a passive banner with the passive
   icon, "Passive" and "always on".
4. **Given** any card, **When** its front is drawn, **Then** the right side of its type line is empty, because
   the banner now holds the action.
5. **Given** cards of all three kinds printed in greyscale, **When** they are compared, **Then** the kinds differ
   by fill, icon and words.

---

### User Story 2 - See when an ability applies (Priority: P2)

A player needs to know when a card applies. The condition is in the banner, in the same place on every card,
instead of somewhere in the summary.

**Why this priority**: the kind tells a player to watch for something, and the condition tells them what.

**Independent Test**: print every card in the tables under "Supplied cards" and compare its banner with its row.

**Acceptance Scenarios**:

1. **Given** Uncanny Dodge, **When** its front is drawn, **Then** it has a triggered banner with the reaction icon,
   "Reaction" and "when an attacker you see hits you".
2. **Given** the Monk's Unarmored Defense, **When** its front is drawn, **Then** its passive banner says "while
   you have no armor or Shield".
3. **Given** Hail of Thorns, a bonus action cast after a hit, **When** its front is drawn, **Then** it has an
   active banner that says "Bonus action" and "right after a ranged hit".
4. **Given** a card with a condition in its banner, **When** its front is drawn, **Then** its summary doesn't
   repeat that condition, and its back still has the full rules.

---

### User Story 3 - Add a card with the right banner (Priority: P3)

A player or DM writes a card file and says what kind of ability it is. If they leave it out or contradict
themselves, the message says which file and field is wrong.

**Why this priority**: a forgotten kind would bring back the misleading "Always on" label.

**Independent Test**: copy a supplied card, change its kind and condition, and print it. Then make one mistake at
a time and check each message.

**Acceptance Scenarios**:

1. **Given** a class feature that takes no action and gives no kind, **When** the deck is checked, **Then** the
   run fails, names the file and field, lists the accepted kinds and writes no PDF.
2. **Given** a triggered card or a reaction with no condition, **When** the deck is checked, **Then** the run
   fails and says that it needs one.
3. **Given** a card that takes a bonus action and also gives a kind, **When** the deck is checked, **Then** the
   run fails and says that the action already decides the kind.
4. **Given** a condition too long for one line, **When** the deck is run, **Then** the run fails and gives the
   card, the banner and the overflow in millimetres.

---

### Edge Cases

- **Reactions**: a reaction is always triggered, because it needs something to react to. It keeps its own icon
  and the word "Reaction", so a player can tell that it uses up their reaction.
- **Actions with a condition**: a smite spell is cast after a hit but uses a bonus action. It is active, with its
  condition after the action.
- **Several abilities on one card**: the banner describes the card's main use, as the type line did before. The
  text covers the rest. Crossbow Expert shows its bonus action, and its summary still gives its lasting benefits.
- **Triggered or passive?** It is triggered if the player has to decide, roll or spend something at that moment.
  It is passive if it applies without that. Assassinate gives Advantage by itself, so it is passive.
- **A bonus to only some rolls**: if the summary already names the rolls it changes, such as Archery's ranged
  attacks, the banner says "always on".
- **Limited uses**: how often a card can be used stays in the footer. It doesn't decide the kind.
- **A pool of points**, such as Ki: it is passive, because spending points happens on other cards.
- **Longer casting or activation time**: it is active. The banner shows the time in words, such as "1 minute", with no
  icon, as the type line did before.
- **Weapons**: every weapon has an active banner with its action.
- **Your own pictures**: the art zone is less tall, so a picture loses a little more at its top and bottom.
- **Picture backs and rules backs**: they don't change.

## Requirements *(mandatory)*

### Functional Requirements

**Banner**

- **FR-001**: Every card front MUST have one ability banner, for all five card types, in the same place.
- **FR-002**: The banner MUST hold, from left to right, an icon, one of the words below, and the condition if the
  card has one:

  | Card | Kind | Icon | Words |
  | --- | --- | --- | --- |
  | Takes an action | Active | Action | "Action" |
  | Takes a bonus action | Active | Bonus action | "Bonus action" |
  | Takes a longer time | Active | None | The time, such as "1 minute" |
  | Takes a reaction | Triggered | Reaction | "Reaction" |
  | Takes no action, triggered | Triggered | Trigger | "Trigger" |
  | Takes no action, passive | Passive | Passive | "Passive" |

- **FR-003**: A passive card with no condition MUST say "always on" in its place. No other card MAY say "Always
  on", and "No action" MUST NOT be printed on any card.
- **FR-004**: The words MUST be bold and the condition regular, both at 7 pt, on one line.
- **FR-005**: The three kinds MUST look different without colour:

  | Kind | Fill | Edge | Text |
  | --- | --- | --- | --- |
  | Active | `#2B2118` throughout | None | White |
  | Triggered | `#2B2118` behind the icon and words, `#FFFFFF` behind the condition | 0.3 mm, `#2B2118` | White, then `#2B2118` |
  | Passive | None, so the parchment shows | 0.2 mm, `#B08D3C` | `#2B2118` |

- **FR-006**: There MUST be two new icons, a lightning bolt for "Trigger" and a check mark for "Passive". They
  MUST be original drawings that follow the existing icon rules. Each MUST look different in black and white from
  every other icon.

**Layout**

- **FR-007**: The front zones MUST be as follows. Zones that aren't listed MUST NOT move or change size:

  | Zone | Before | Now |
  | --- | --- | --- |
  | Art | 11–38 mm | 11–33 mm |
  | Ability banner | None | 33–38 mm, as wide as the art |
  | Type line | 39–44 mm, with the action at the right | 39–44 mm, with nothing at the right |

- **FR-008**: Card art MUST fill the 53 × 22 mm art zone, by the existing rules for cropping. The smallest size that prints
  without a warning MUST be 626 × 260 px. Badges MUST stay at the top left of the art.
- **FR-009**: The symbol in every supplied picture MUST be whole in the new art zone. Picture files MUST NOT need
  to change.
- **FR-010**: The banner MUST scale with the card at mini size, and MUST work the same with every paper size, flip
  setting, offset and backs order.

**Card format and checks**

- **FR-011**: A card that takes no action and has no longer time MUST say whether it is triggered or passive. A
  card that says neither MUST be refused.
- **FR-012**: A card that takes an action, bonus action, reaction or longer time MUST NOT also give a kind,
  because that already decides it.
- **FR-013**: Any card MUST be able to give a condition in short words. It MUST be required on triggered cards,
  including reactions, and optional on all others.
- **FR-014**: A passive card's condition MUST start with "while", so that it reads differently from a trigger. A
  passive card that says anything else MUST be refused.
- **FR-015**: A blank deck and a filled deck MUST print the same banner. A condition MUST NOT hold anything that
  belongs to a specific character.
- **FR-016**: All existing checks MUST cover the banner, including missing, unknown or wrong fields, characters
  missing from the fonts and text overflow. Messages MUST name the file and field, or the card, zone and overflow
  in millimetres.

**Supplied cards**

- **FR-017**: The 30 supplied cards that take no action and no longer time MUST have the kind and condition in
  table A. The 6 supplied reactions MUST have the condition in table B, and these 10 active cards the condition in
  table C. All other supplied cards MUST need no change.
- **FR-018**: On a card in these tables, the summary MUST NOT repeat the banner's condition. Any part of the rule
  that the banner leaves out MUST stay in the summary. Rules text on backs MUST NOT change.

**Table A: takes no action**

| Card | Kind | Condition |
| --- | --- | --- |
| Assassinate | Passive | while the target hasn't had a turn |
| Bonus Proficiencies (Assassin) | Passive | |
| Danger Sense | Passive | while you aren't Incapacitated |
| Dread Ambusher | Triggered | on your first turn of a fight |
| Expertise (Rogue) | Passive | |
| Favored Enemy (2014) | Passive | |
| Improved Critical | Passive | |
| Jack of All Trades | Passive | |
| Ki | Passive | |
| Open Hand Technique | Triggered | when a Flurry of Blows strike hits |
| Reckless Attack | Triggered | on your first attack of your turn |
| Sneak Attack | Triggered | when your attack hits |
| Song of Rest | Triggered | when allies take a Short Rest |
| Thieves' Cant | Passive | |
| Umbral Sight | Passive | |
| Unarmored Defense (Barbarian) | Passive | while you wear no armor |
| Unarmored Defense (Monk) | Passive | while you have no armor or Shield |
| Unarmored Movement | Passive | while you have no armor or Shield |
| Alert | Triggered | when you roll Initiative |
| Archery | Passive | |
| Boon of Fate | Triggered | after a d20 roll near you |
| Crossbow Expert | Passive | |
| Grappler | Triggered | when your Unarmed Strike hits |
| Magic Initiate | Passive | |
| Mobile (2014) | Passive | |
| Speedy | Passive | |
| Cloak of Protection | Passive | while you wear it |
| The Fifth String | Triggered | when you cast a one-target spell |
| The Unanimous Coin | Triggered | when a fight starts |
| The Unfinished Lesson | Triggered | when your Unarmed Strike hits |

**Table B: reactions**

| Card | Condition |
| --- | --- |
| Deflect Missiles | when a ranged weapon hits you |
| Uncanny Dodge | when an attacker you see hits you |
| Counterspell | when you see a creature cast a spell |
| Feather Fall | when a creature falls |
| Hellish Rebuke | when a creature you see hurts you |
| Shield | when an attack hits you |

**Table C: active, with a condition**

| Card | Condition |
| --- | --- |
| Divine Smite | right after a melee hit |
| Ensnaring Strike | right after a weapon hit |
| Hail of Thorns | right after a ranged hit |
| Searing Smite | right after a melee hit |
| Shining Smite | right after a melee hit |
| Flurry of Blows | right after the Attack action |
| Storm Aura: Sea | while raging |
| Crossbow Expert (2014) | after a one-handed attack |
| Boon of the Night Spirit | in Dim Light or Darkness |
| Puddle's Cork | when you rage |

**Documents**

- **FR-019**: The README MUST explain the three kinds, the banner and its icons, how to choose between triggered
  and passive, the new card fields and the new art size. The product spec MUST describe the banner, the new zones
  and the new fields, and MUST drop "Always on" and "No action" from the type line.

### Key Entities

- **Ability kind**: active, triggered or passive. The card's action or longer time decides it. A card with
  neither says it.
- **Condition**: short words for when or while the ability applies. It belongs to the card, not to a character.
- **Ability banner**: the strip under the art that shows the kind, the action and the condition.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 350 supplied cards print with a banner and no errors, on A4 and Letter and in standard and mini
  size.
- **SC-002**: Every card in tables A, B and C prints the kind and condition in its row, and no supplied card that
  waits for a trigger is labelled as always on.
- **SC-003**: In greyscale, all three kinds can be told apart with the words covered.
- **SC-004**: Text in every banner has a contrast ratio of at least 4.5:1 against what is behind it.
- **SC-005**: Below the type line, every supplied card that isn't in the three tables prints as it did before this
  feature. Every back prints as before.
- **SC-006**: Given nine mixed cards, a new player can sort them into "use on my turn", "watch for" and "already
  counted" within 60 seconds, with at most one mistake. Until someone tries this on paper, it is reported as not
  done.

## Assumptions

- **All card types get a banner**: weapons and most spells are simply active, but the constitution asks for each
  kind of information to be in the same place on every card.
- **Shorter art makes the room**: nothing below the banner moves, so existing text still fits.
- **Three kinds, not more**: a fourth, such as for pools of points, would be one more thing for a new player to
  learn and would cover only Ki.
- **No colour code for kinds**: title bar colours already show the card type or spell school.
- **A check mark for passive**: the mockup used a shield, which looks too much like the Abjuration icon. The check
  mark says "already counted".
- **Conditions are short forms**: they remind the player when to look at the card. The back has the exact rule.
- **Wording checked**: in planning, the tables' conditions were checked against SRD 5.2.1, or the card's own rules
  text where the card isn't in it, and all of them fit. [research.md](./research.md) has the results.
- **Older specs**: where features 003, 006, 008, 009 and 010 describe the art zone, the action on the type line,
  "Always on" or "No action", this spec replaces them.

## Dependencies

- The project constitution v1.3.0, `docs/product-spec.md` and features 003 to 010. The constitution needs no
  amendment.
- **Physical test print**: this feature changes the visible card layout but not page geometry. The print tests
  from features 001 and 007 are still not done. No cards are printed for use until the test for their size passes.
