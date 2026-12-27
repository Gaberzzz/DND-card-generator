# Feature Specification: Card Front Template with Circles

**Feature Branch**: `claude/inspiring-noether-jow0nx`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Build step 3 from docs/product-spec.md: the front template with circles. Leave the other steps out."

This feature draws the first real cards. A deck run now makes PDFs whose fronts show each card's name,
rolls, short text and range, with empty circles for a player to fill in. The look is plain, and the
backs are placeholders until step 4.

**In scope**: one front template for weapons and spells, empty circles and their labels, card art when
a card has it, checks that front text fits, and the three PDFs for a deck.

**Out of scope**: card backs and their overflow checks (step 4), numbers inside circles (step 5), and
frame art, icons, parchment and title bar colours (step 6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print fronts a new player can use (Priority: P1)

Someone runs the tool on a deck and gets PDFs with a readable front for every card. A new player can
find what to roll, and see what to write in each circle, without opening a rulebook.

**Why this priority**: the front is what a player uses at the table, and later steps build on it.

**Independent Test**: run the tool on the supplied test deck, and compare each front with its card file
and the zones in this spec.

**Acceptance Scenarios**:

1. **Given** the supplied deck of six cards, **When** it is run, **Then** the fronts, backs and combined
   PDFs are saved, with 1, 1 and 2 pages, and the six fronts are in deck order.
2. **Given** Longsword, **When** its front is drawn, **Then** it shows `d20 +` and a circle labelled
   "STR + PROF", `1d8 +` and a circle labelled "STR", and "Two hands: roll 1d10 instead."
3. **Given** Fire Bolt, **When** its front is drawn, **Then** its damage shows `1d10` with no circle and
   the label "no bonus".
4. **Given** Burning Hands, **When** its front is drawn, **Then** it shows a DEX save with `DC` and a
   circle labelled "8 + PROF + SPELL", `3d6` fire damage, and that a success means half damage.
5. **Given** Magic Missile, **When** its front is drawn, **Then** it shows "3 darts, 1d4 + 1 each" and
   "always hits", with no circle.
6. **Given** a weapon and a spell side by side, **When** their fronts are compared, **Then** the name,
   rolls, text and range are in the same places.

---

### User Story 2 - Catch text that doesn't fit (Priority: P2)

Someone writes a summary that is too long for the card. The tool stops and says which card, which part
of the front, and how far the text goes over, so they can shorten it.

**Why this priority**: the constitution doesn't allow a PDF with cut-off or overlapping text. Anyone
adding their own cards will hit this early.

**Independent Test**: lengthen the text in one zone at a time, and check that each run fails, names the
card and zone, and saves nothing.

**Acceptance Scenarios**:

1. **Given** a card whose summary is too long, **When** its deck is run, **Then** the run fails with the
   card's file, the text zone and the overflow in millimetres.
2. **Given** two cards with text that doesn't fit, **When** their deck is run, **Then** one run reports
   both.
3. **Given** PDFs from an earlier run, **When** a new run fails, **Then** the earlier PDFs are unchanged.

---

### User Story 3 - Show card art (Priority: P3)

Someone adds a picture to a card. It appears on the front without being stretched, and the tool warns
them if it will look blurry in print.

**Why this priority**: the card format already accepts art, but cards work without it, and none of the
test cards has any.

**Independent Test**: give one card a large picture, one a small picture and one no picture, then
compare the fronts and warnings.

**Acceptance Scenarios**:

1. **Given** a card with a large enough picture, **When** its deck is run, **Then** the picture fills the
   art zone in its original proportions, with no warning.
2. **Given** a card with a picture smaller than 626 × 319 px, **When** its deck is run, **Then** the
   picture is used, and a warning gives the card, the picture's size and the size needed.
3. **Given** a card with no picture, **When** its deck is run, **Then** its art zone shows its card type
   in words, and a warning names the card.

---

### Edge Cases

- **Card with no rolls**: the rolls zone says "No roll needed", and the other zones stay in place.
- **Card with one roll**: it starts where a first roll always starts and can use the zone's full width.
- **Long card name**: it shrinks just enough to fit on one line, down to 8 pt. If it still doesn't fit, it is an
  error.
- **One word wider than its zone**: an error, the same as text that is too tall.
- **Spell that takes longer than one action, bonus action or reaction**: the type line shows its casting
  time, such as "1 minute".
- **Spell with both concentration and ritual**: both words show, without covering each other.
- **Filled deck**: circles print empty, and a warning says that filling them in isn't available yet.
- **Character missing from the card fonts**: an error naming the card and the character, because another
  font must not be used silently.
- **Art file that isn't a picture the tool can read**: a warning, and the card type shows instead.
- **Quantity above 1**: every copy is printed, next to the others, in deck order.
- **More than nine cards**: the next sheet starts, and the last sheet can be part-filled.

## Requirements *(mandatory)*

### Functional Requirements

**Front layout**

- **FR-001**: Weapons and spells MUST share one 63 × 88 mm front with these zones. Heights are measured
  from the top of the card, and every zone runs from 5 mm inside the left edge to 5 mm inside the right.

  | Zone | Position | Weapon | Spell |
  | --- | --- | --- | --- |
  | Title bar | 5–10 mm | Name | Name |
  | Art | 11–38 mm | Picture | Picture, concentration, ritual |
  | Type line | 39–44 mm | `typeLine`, action type | `typeLine`, action type |
  | Rolls | 45–61 mm | Up to two rolls | Up to two rolls |
  | Text | 62–78 mm | See FR-012 | See FR-012 |
  | Footer | 79–83 mm | Range | Range, area, duration |

- **FR-002**: Every front and back MUST have a flat 3 mm border in `#3A2A1C`. Everything else the tool
  draws in this step MUST be dark on white, apart from card art.
- **FR-003**: Card names MUST be 10 pt Cinzel. All other text MUST be Alegreya Sans, with dice at 11 pt,
  body text at least 7 pt and labels at least 6 pt. Text MUST NOT be shrunk to fit, except that a name
  too long for one line MUST shrink just enough to fit, and never below 8 pt. (Changed on 2026-12-27 at the project owner's request.)
- **FR-004**: The title bar MUST hold only the name, on one line. The type line MUST show the action type at
  its right end, in bold, as "Action", "Bonus action" or "Reaction", or the casting time for a spell
  without one. The first letter is a capital. A spell's level is in its `typeLine`, so it isn't repeated.
  (Changed on 2026-12-27 at the project owner's request; the action type and a spell's level were in the
  title bar.)
- **FR-005**: Spells that need concentration or can be cast as rituals MUST show the word
  "Concentration" or "Ritual" in the art zone, readable over any picture.

**Rolls and circles**

- **FR-006**: Rolls MUST appear in card order from left to right. Each has a heading, a roll line and a
  label under it:

  | `kind` | Heading | Roll line | Label |
  | --- | --- | --- | --- |
  | `attack` | To hit | `d20 + ◯` | The formula |
  | `damage` with a formula | Damage type, such as "Slashing damage" | dice `+ ◯` | The formula |
  | `damage` without one | Damage type | dice | no bonus |
  | `save` | Ability, such as "DEX save" | `DC ◯` | The formula |
  | `heal` | Healing | dice `+ ◯` | The formula |
  | `auto` | Damage type | dice | always hits |

- **FR-007**: A roll with a `count` MUST put the count and its label before the roll line and "each"
  after it, such as "3 darts, 1d4 + 1 each".
- **FR-008**: Circles MUST be 9 mm across and white with a dark outline, and MUST be empty in this step.
  Every circle MUST come straight after a printed `+` or `DC`.
- **FR-009**: A formula label MUST list the terms in the card's order, joined by `+`. A negative number
  is joined by `−` instead, such as "STR − 1". `FINESSE` MUST print as "higher STR/DEX".
- **FR-010**: A card with no rolls MUST say "No roll needed" in the rolls zone.

**Text and footer**

- **FR-011**: Text taken from a card file MUST print in full and unchanged, except for the capital
  letters described in FR-004 and FR-014.
- **FR-012**: The text zone MUST show the lines that apply to the card, in this order:

  | Line | Shown when | Example |
  | --- | --- | --- |
  | Summary | always | A reliable blade for one or two hands. |
  | Save result | there is a save roll | On a success: half damage. (`none`: On a success: no effect.) |
  | Properties | a weapon has any | Ammunition, two-handed. |
  | Alternative damage | a weapon has it | Two hands: roll 1d10 instead. |
  | Tip | the card has one | Tip: Each attack uses one arrow. |

- **FR-013**: A weapon's footer MUST show "Melee, 5 ft" when it has no long range, "Thrown, 20/60 ft"
  when it has one and the `thrown` property, and otherwise "Ranged, 80/320 ft".
- **FR-014**: A spell's footer MUST show its range, area if it has one, and duration, separated by
  commas. Only the first part keeps its capital, such as "Self, 15 ft cone, instant".
- **FR-015**: The summary of Burning Hands MUST become "Everyone in the cone saves.", because the save
  result line now says the rest.

**Art**

- **FR-016**: Card art in PNG, JPEG or WebP format MUST fill the 53 × 27 mm art zone. It MUST keep its
  proportions, be centred, and have anything outside the zone cropped.
- **FR-017**: Art narrower than 626 px or shorter than 319 px MUST be used with a warning that gives the
  card, the picture's size and the size needed.
- **FR-018**: A card with no art, a missing art file, or a file that can't be read as a picture MUST show
  "Weapon" or "Spell" in the art zone. A warning MUST name the card and tell the three cases apart. It
  MUST NOT mention a type icon, because icons arrive in step 6.

**Fit checks**

- **FR-019**: Text that goes outside its front zone, in either direction, or overlaps other text or a
  circle MUST be an error. It MUST NOT be clipped, hidden or shrunk.
- **FR-020**: Each of these errors MUST name the card's file, the zone, and the overflow or overlap in
  millimetres to one decimal place. One run MUST report every one it finds, once per card however many
  copies are printed.
- **FR-021**: A character that the bundled fonts don't have MUST be an error naming the card and the
  character.

**Deck output**

- **FR-022**: A valid deck MUST produce fronts, backs and combined PDFs that follow every layout,
  mirroring and output rule in `specs/001-print-layout-calibration`, including cut marks and sheet
  labels. Calibration arrows and scales MUST NOT appear.
- **FR-023**: Cards MUST print in deck order, with a card's copies next to each other. A deck of more
  than 900 cards, or 100 sheets, MUST be an error, because it is almost certainly a mistyped quantity.
- **FR-024**: The combined PDF's default path MUST be `out/<deck>.pdf`, using the deck file's name
  without its extension. All print options and `--out` MUST work with a deck.
- **FR-025**: In this step, every back MUST be a placeholder with the card's name and the words "Back not
  ready yet", whatever the deck's `back` setting is. Its position and rotation MUST be right.
- **FR-026**: A deck with `fill: true` MUST print empty circles, with a warning that filling them in
  isn't available yet. Its character MUST still be checked as before.
- **FR-027**: A run with any error MUST save no PDF, keep earlier files and fail with a non-zero exit
  code. A run with only warnings MUST succeed.
- **FR-028**: A successful run MUST list the cards and sheets as before, then the saved files, the
  reminder to print at 100% scale, and that the backs are placeholders, so the cards aren't ready to use.
- **FR-029**: The same files and options MUST always give the same visible pages and messages, and a run
  MUST NOT need network access. The calibration deck MUST look and work exactly as before.
- **FR-030**: The README MUST explain how to print a deck, what each circle and label means, how to add
  art, and what to do when text doesn't fit.

### Key Entities

- **Card front**: one card's face, made of six fixed zones. It is drawn from the card file alone, plus
  its picture.
- **Zone**: a fixed area of the front that holds one kind of information, in the same place on every
  card.
- **Circle**: an empty space where a player writes one number. It belongs to a roll, and its label says
  what to add up.
- **Placeholder back**: a temporary back that shows which card it belongs to. Step 4 replaces it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All six test cards print with no errors, and every front value matches its card file.
- **SC-002**: Someone new to the game, shown any test card's front, can say what to roll and what goes in
  each circle within 10 seconds, using only the card.
- **SC-003**: In the generated files, every zone is within 0.1 mm of its position, circles are 9 mm
  across, and no text is less than 5 mm from a card edge.
- **SC-004**: Every front can be read in a black-and-white print, with no meaning lost.
- **SC-005**: Text too long for its zone is caught in each of the five text zones, and no failed run
  creates or changes a PDF.
- **SC-006**: A new weapon or spell prints with one new card file and one new deck entry, and no code
  change.
- **SC-007**: Decks of 1, 9, 10 and 18 cards make 2, 2, 4 and 4 combined pages, with every placeholder
  back behind its own front for both paper sizes and both flip settings.
- **SC-008**: A deck of 90 cards finishes in under 30 seconds on an ordinary laptop.

SC-002 needs a person who is new to the game, and SC-004 needs a look at a greyscale copy. Until someone
does them, they are reported as not done.

## Assumptions

- **Front fit checks move into this step**: the product spec had all overflow checks in step 4, but the
  constitution doesn't allow a PDF with overflowing text. Step 4 adds the same checks for backs.
- **Placeholder backs**: making all three files now keeps one set of output rules and lets names be
  checked front to back. The words on the back stop them being mistaken for finished cards.
- **Filled decks are a warning**: a card with empty circles is still usable, which the constitution
  treats as a warning and not an error.
- **Damage type in the heading**: the product spec's drawing had it in the text zone. The heading puts it
  beside the dice and leaves more room for text.
- **Fonts now, colours later**: a font decides what fits, so changing it in step 6 could break cards that
  passed. The border colour is set now because the constitution requires a shared border.
- **Thrown weapons**: the card format has one range, so a thrown melee weapon's footer shows only its
  thrown range. Its reach in melee can go in the summary or tip.
- **Weapon Mastery, rules text, components and scaling** belong on the back, so this step doesn't print
  them.
- **Physical print test**: the test from step 1 is still not done. This step changes visible card layout
  but not page geometry, so it can go ahead, but no real cards are printed for use until that test passes.
- **Dependencies**: the project constitution v1.1.0, `docs/product-spec.md`,
  `specs/001-print-layout-calibration` and `specs/002-card-data-loader`. This spec replaces the second
  one's rule that a deck run makes no PDF (FR-023) and its type icon wording (FR-021).
