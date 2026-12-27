# Feature Specification: Card Back Template

**Feature Branch**: `claude/dazzling-noether-s69o5z`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "step 4 of the spec" (step 4 of the build order in docs/product-spec.md: the
back template, and overflow checks for the back)

This feature replaces the placeholder backs with real ones. Each back holds the card's full rules, so a
player can settle a question by turning the card over. Text that doesn't fit stops the run, as it already
does on the front. A deck can use one shared picture for its backs instead.

**In scope**: one back template for weapons and spells, checks that back text fits, and picture backs.

**Out of scope**: numbers inside circles (step 5), and frame art, icons, parchment and title bar colours
(step 6). Fronts don't change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read the full rules on the back (Priority: P1)

Someone prints a deck, and every card's back has its full rules. A player turns the card over to see how
the weapon or spell works, without opening a rulebook.

**Why this priority**: the backs are the last missing part of a usable blank card.

**Independent Test**: run the tool on the supplied test deck, and compare each back with its card file.

**Acceptance Scenarios**:

1. **Given** the supplied deck of six cards, **When** it is run, **Then** every back shows its card's
   name, rules and ID, and sits behind its own front.
2. **Given** Longsword, **When** its back is drawn, **Then** Sap and its text appear under the heading
   "Only if you have Weapon Mastery".
3. **Given** Fire Bolt, **When** its back is drawn, **Then** it shows its damage at levels 5, 11 and 17
   under "At higher levels", and "Components: verbal, somatic".
4. **Given** any test card, **When** its back is drawn, **Then** it has no circle and no "Back not ready
   yet".

---

### User Story 2 - Catch back text that doesn't fit (Priority: P2)

Someone writes rules that are too long for the back. The tool stops and says which card, which part of the
back, and how far the text goes over, so they can shorten it.

**Why this priority**: the constitution doesn't allow a PDF with cut-off text, and rules are the longest
text on a card.

**Independent Test**: lengthen the text in one zone of the back at a time, and check that each run fails,
names the card and zone, and saves nothing.

**Acceptance Scenarios**:

1. **Given** a card whose rules are too long, **When** its deck is run, **Then** the run fails with the
   card's file, the back's rules zone, the overflow in millimetres and the fields to shorten.
2. **Given** one card with too much text on its front and another with too much on its back, **When** their
   deck is run, **Then** one run reports both, and each message says which side it means.
3. **Given** PDFs from an earlier run, **When** a new run fails, **Then** the earlier PDFs are unchanged.

---

### User Story 3 - Use one picture for every back (Priority: P3)

Someone wants a deck that looks like a trading card game. They name a picture in the deck file, and every
back shows it instead of rules.

**Why this priority**: the deck format already accepts this setting, but rules backs suit new players
better and are the default.

**Independent Test**: run one deck with a large picture, a small picture, a broken picture and no picture,
then compare the backs and warnings.

**Acceptance Scenarios**:

1. **Given** a deck with `"back": "art"` and a large enough picture, **When** it is run, **Then** every
   back shows the picture inside the shared border, with no words and no warning about the back.
2. **Given** the same deck with `--flip short`, **When** it is run, **Then** the picture is turned 180° on
   the page, as a rules back would be.
3. **Given** a deck with `"back": "art"` and a missing picture, **When** it is run, **Then** it prints
   rules backs, and a warning says why.

---

### Edge Cases

- **Weapon without a mastery property**: the mastery heading and text are both left out.
- **Spell without scaling**: the "At higher levels" heading is left out.
- **Spell with a material component**: the material follows in brackets, such as "material (a bit of
  sponge)".
- **Spell with no components**: the back says "Components: none".
- **Rules with line breaks**: the breaks are kept.
- **One word wider than its zone**: an error, the same as text that is too tall. This includes long IDs.
- **Rules too long for a deck with picture backs**: not an error, because the rules aren't printed. If the
  picture can't be used, the rules are printed, so they are checked.
- **Character missing from the card fonts**: an error, for back text as well as front text.
- **`backArt` in a deck that prints rules backs**: the picture isn't used or checked, so someone can switch
  between the two by changing `back` alone.
- **Part-filled last sheet**: unused slots stay blank with both kinds of back.

## Requirements *(mandatory)*

### Functional Requirements

**Back layout**

- **FR-001**: Weapons and spells MUST share one 63 × 88 mm back with these zones. Heights are measured
  from the top of the card, and every zone runs from 5 mm inside the left edge to 5 mm inside the right.

  | Zone | Position | Holds |
  | --- | --- | --- |
  | Title bar | 5–10 mm | Name |
  | Rules | 11–78 mm | See FR-004 |
  | Footer | 79–83 mm | Card ID |

- **FR-002**: Backs MUST have the same flat 3 mm `#3A2A1C` border as fronts. Everything else on a rules
  back MUST be dark on white in this step.
- **FR-003**: Names MUST be 10 pt Cinzel. All other text MUST be Alegreya Sans, with rules text and
  headings at least 7 pt and the card ID at least 6 pt. Text MUST NOT be shrunk to fit, except that a
  name MUST be the same size as on the front, which can be down to 8 pt. (Changed on 2026-12-27 at the project owner's request,
  with a shorter title bar and taller rules zone.)

**Back text**

- **FR-004**: The rules zone MUST show the parts that apply to the card, from the top down in this order:

  | Part | Shown when | Heading |
  | --- | --- | --- |
  | `rules` | always | none |
  | `scaling` | a spell has it | At higher levels |
  | `components` | the card is a spell | none, see FR-005 |
  | `mastery` name and text | a weapon has it | Only if you have Weapon Mastery |

- **FR-005**: Components MUST be written as words, in the order verbal, somatic, material, such as
  "Components: verbal, somatic". A material MUST be given in brackets after "material".
- **FR-006**: The parts MUST be visibly separate, and headings MUST stand out without relying on colour.
- **FR-007**: Text taken from a card file MUST print in full and unchanged, including line breaks.
- **FR-008**: A back MUST NOT have circles or values that belong to a character. It MUST be the same
  whatever the deck's `fill` and `character` settings are.

**Fit checks**

- **FR-009**: Back text that goes outside its zone, in either direction, or overlaps other text MUST be an
  error. It MUST NOT be clipped, hidden or shrunk.
- **FR-010**: Each error about text that doesn't fit, on either side, MUST name the card's file,
  the side, the zone, the overflow in millimetres to one decimal place, and the fields that can be
  shortened.
- **FR-011**: A character on the back that the bundled fonts don't have MUST be an error naming the card
  and the character.
- **FR-012**: One run MUST report every text problem on both sides, once per card however many copies are
  printed. Only text that would be printed is checked.

**Picture backs**

- **FR-013**: A deck MAY set `backArt`, a picture's path from the project folder. With `"back": "art"`,
  every back MUST show that picture and no text.
- **FR-014**: The picture MUST be PNG, JPEG or WebP and fill the 57 × 82 mm inside the border. It MUST
  keep its proportions, be centred, and have anything outside that space cropped.
- **FR-015**: A picture narrower than 674 px or shorter than 969 px, which is below 300 dpi, MUST be used
  with one warning that gives its size and the size needed.
- **FR-016**: If `back` is `art` and `backArt` is left out, its file is missing, or the file can't be read
  as a picture, the deck MUST print rules backs. One warning MUST name the deck file and tell the three
  cases apart.

**Deck output**

- **FR-017**: Both kinds of back MUST follow every mirroring, rotation, offset and output rule in
  `specs/001-print-layout-calibration`. The placeholder back MUST no longer appear anywhere.
- **FR-018**: A run with any error MUST save no PDF, keep earlier files and fail with a non-zero exit code.
  A run with only warnings MUST succeed.
- **FR-019**: A successful run MUST no longer say that backs are placeholders. It MUST still remind the user
  to print at 100% scale, and to line up the calibration deck before printing cards for use.
- **FR-020**: The same files and options MUST always give the same visible pages and messages, and a run
  MUST NOT need network access. Fronts and the calibration deck MUST look exactly as before.
- **FR-021**: The README MUST explain what is on a back, how to use a picture back, and what to do when
  back text doesn't fit. It MUST no longer say that backs are unfinished.

### Key Entities

- **Rules back**: one card's reverse side, made of three fixed zones and drawn from the card file alone.
- **Picture back**: a reverse side that is the same for every card in a deck, made of the shared border and
  one picture.
- **Deck**: gains one optional field, `backArt`, the path of the picture for its backs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All six test cards print with no errors, and all the text on every back matches its card
  file.
- **SC-002**: Someone new to the game, given any test spell, can use its back to say what changes at higher
  levels within 15 seconds.
- **SC-003**: In the generated files, every zone is within 0.1 mm of its position, and no text on a rules
  back is less than 5 mm from a card edge.
- **SC-004**: Every rules back can be read in a black-and-white print, with no meaning lost.
- **SC-005**: Text too long for its zone is caught in each of the three back zones, and no failed run
  creates or changes a PDF.
- **SC-006**: A spell with 600 characters of ordinary English rules, one line of scaling, and verbal and
  somatic components fits on its back.
- **SC-007**: Decks of 1, 9, 10 and 18 cards make 2, 2, 4 and 4 combined pages, with every back behind its
  own front for both paper sizes and both flip settings.
- **SC-008**: A deck of 90 cards finishes in under 30 seconds on an ordinary laptop.

SC-002 needs a person who is new to the game, and SC-004 needs a look at a greyscale copy. Until someone
does them, they are reported as not done.

## Assumptions

- **Source of the picture**: the project owner chose a picture named by each deck, over a built-in design or
  removing picture backs. The tool doesn't supply a picture.
- **Unusable picture is a warning**: the constitution treats missing art as a warning, and rules backs leave
  the cards usable.
- **"At higher levels" for all spells**: cantrips improve with character level and other spells with slot
  level. One heading covers both, and the scaling text says which it is.
- **Components in words**: a new player may not know what V, S and M mean.
- **Casting details**: `castingTime` isn't on the back. If a reaction spell needs a trigger, it belongs in
  `rules`.
- **Test card text**: the test cards' text may be shortened if it doesn't fit, as long as the rules stay
  correct.
- **Physical print test**: the test from step 1 is still not done. This step changes visible card layout but
  not page geometry, so it can go ahead, but no real cards are printed for use until that test passes.
- **Dependencies**: the project constitution v1.1.0, `docs/product-spec.md` and the specs for steps 1 to 3.
  This spec replaces the placeholder back in `specs/003-card-front-template` (FR-025 and part of FR-028),
  adds the side to the zone names in its messages (FR-020), such as `front text` instead of `text`,
  and adds `backArt` to the deck format in `specs/002-card-data-loader` (FR-013).
