# Feature Specification: High Fantasy Frame Art, Icons and Colours

**Feature Branch**: `claude/compassionate-fermat-u17dw8`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "step 6 of the spec" (step 6 of the build order in docs/product-spec.md:
high fantasy frame art, icons and colours)

Until now cards are dark on white, with words where icons will go. This feature gives fronts and rules
backs the classic high fantasy look from the product spec: parchment, thin gold lines, small leaf
corners and jewel-coloured title bars. It adds icons that repeat what each colour and word means, so the
cards stay readable in black and white.

**In scope**: the parchment body, gold rules and leaf corners, title bar colours for weapons and each
spell school, icons for card types, spell schools, action types, concentration and ritual, the type icon
shown when a card has no usable art, and the README's key to the icons.

**Out of scope**: card text, zone positions, fonts and type sizes, which don't change. Picture backs,
page geometry, mirroring, the calibration deck and filled numbers don't change. Choosing an art source
for card pictures stays an open decision in the product spec.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print cards that look like a spellbook (Priority: P1)

Someone runs the tool on a deck and gets cards with a parchment body, thin gold lines and coloured title
bars: steel for weapons, and one jewel colour for each school of magic.

**Why this priority**: it is the whole point of this step, and the last part of version 1.

**Independent Test**: run the supplied test deck and compare each front and back with the colours and
frame in this spec.

**Acceptance Scenarios**:

1. **Given** the supplied deck of six cards, **When** it is run, **Then** it succeeds with the same
   cards, pages and text as before, and every card has a parchment body inside the dark border.
2. **Given** Longsword, **When** its front and back are drawn, **Then** both title bars are steel
   `#4F5B66` with white text.
3. **Given** Burning Hands, an evocation spell, and Cure Wounds, an abjuration spell, **When** they are
   drawn, **Then** their title bars are `#A3341F` and `#2F5D8A`, front and back.
4. **Given** any card, **When** it is drawn, **Then** a thin gold rule frames the card body, with a
   small leaf at each corner, and no line or leaf touches any text or circle.
5. **Given** a filled and a blank deck, **When** both are run, **Then** circles stay white with a dark
   outline, and their numbers look as before.

---

### User Story 2 - Tell cards apart without colour (Priority: P2)

A new player has cards printed in black and white. They can still tell a weapon from a spell, which
school a spell belongs to, and whether it takes an action, a bonus action or a reaction.

**Why this priority**: the constitution doesn't allow meaning that depends on colour alone, and many
home printers print in greyscale to save ink.

**Independent Test**: print the test deck in greyscale, and name each card's type, school and action
type from the icons and words alone.

**Acceptance Scenarios**:

1. **Given** any weapon, **When** its front is drawn, **Then** a weapon icon comes before its type line.
2. **Given** any spell, **When** its front is drawn, **Then** its school's icon comes before its type
   line, and each of the eight schools has a different icon.
3. **Given** Longsword, which takes an action, **When** its front is drawn, **Then** the action icon
   comes before the word "Action" at the right of the type line.
4. **Given** a spell with a casting time of one minute, **When** its front is drawn, **Then** the type
   line shows "1 minute" with no action icon.
5. **Given** a spell that needs concentration and can be cast as a ritual, **When** its front is drawn,
   **Then** each badge shows its icon and its word, and the two don't cover each other.

---

### User Story 3 - See the type icon when there's no art (Priority: P3)

Someone prints a card that has no picture, or whose picture can't be used. Instead of a word in an empty
box, the art zone shows a large icon for the card's type, and the warning says the icon was used.

**Why this priority**: none of the test cards has art, and the art source is still undecided, so every
card in the first print shows this fallback.

**Independent Test**: run one card with no art, one with a missing file and one with a usable picture,
then compare their art zones and warnings.

**Acceptance Scenarios**:

1. **Given** a weapon with no art, **When** it is drawn, **Then** its art zone shows the weapon icon
   and the word "Weapon", and a warning says the type icon is used.
2. **Given** a spell with no art, **When** it is drawn, **Then** its art zone shows its school's icon
   and the word "Spell".
3. **Given** a card with a usable picture, **When** it is drawn, **Then** the picture fills the art
   zone as before, inside a gold outline, with no type icon.

---

### Edge Cases

- **Text that only just fitted before**: icons take room in the type line. A card whose text no longer
  fits there is an error, the same as any other overflow, and is never shrunk.
- **Part-filled last sheet**: unused slots stay blank paper on both sides, with no parchment or frame.
- **Picture backs**: they don't change. The picture fills the space inside the border, with no gold rule,
  leaves or parchment over it.
- **Badges over a picture**: concentration and ritual badges stay readable over any picture.
- **Short-edge flip**: decoration on a back is rotated with the rest of the back.
- **Back offset**: decoration moves with the back, like its text.
- **Calibration deck**: it looks exactly as before, with no parchment, gold or icons.
- **A school or type with no icon**: can't happen, because the schema only allows the eight schools and
  two card types, and every one has an icon.

## Requirements *(mandatory)*

### Functional Requirements

**Frame**

- **FR-001**: The 3 mm outer border MUST stay flat `#3A2A1C` on every front and back.
- **FR-002**: The card body inside the border MUST be parchment `#F6ECD4`, under one shared aged-paper
  texture (`assets/frame/texture.png`, made by `scripts/make-texture.ts`) on every front and rules back.
  The texture lies over the parchment and title bar and under the text, art and circles, uses only the
  frame's own browns and gold, and keeps body text at least 7:1 and white title text at least 4.5:1 at
  its darkest or lightest point. Picture backs have no texture. A missing or broken texture file stops
  the run. (Changed on 2026-12-26 at the project owner's request; this replaced flat parchment.)
- **FR-003**: A thin gold `#B08D3C` rule, 0.3 mm wide, MUST frame the card body 4 mm in from each card
  edge.
- **FR-004**: A small gold leaf MUST sit at each corner of that rule. Each leaf MUST stay inside the
  2 mm band between the border and the 5 mm text margin.
- **FR-005**: On fronts, the art zone MUST have a gold outline in place of today's dark one, and thin
  gold rules MUST separate the type line, rolls, text and footer in the 1 mm gaps between them.
- **FR-006**: On rules backs, a thin gold rule MUST separate the rules zone from the footer, and parts of
  the rules zone MUST stay visibly separate as before.
- **FR-007**: No decoration MUST touch, cover or sit behind any text, circle or icon, and no zone MUST
  move. Decoration MUST NOT count as text in fit checks.

**Colours**

- **FR-008**: Each title bar MUST be filled from the gold rule to the bottom of the title bar zone, at
  10 mm, and across the width inside the gold rule. Its text MUST be white. (Changed on 2026-12-27 at the project owner's request;
  it ended at 13 mm.)
- **FR-009**: A weapon's title bar MUST be steel `#4F5B66`. A spell's title bar MUST use its school's
  colour:

  | School | Colour | School | Colour |
  | --- | --- | --- | --- |
  | Abjuration | `#2F5D8A` | Evocation | `#A3341F` |
  | Conjuration | `#7A5C14` | Illusion | `#6A4A94` |
  | Divination | `#3F6672` | Necromancy | `#3F5B3A` |
  | Enchantment | `#9A3F6B` | Transmutation | `#7A4A22` |

- **FR-010**: A card's rules back MUST use the same title bar colour as its front.
- **FR-011**: Body text MUST be dark brown `#2B2118`. Circles MUST stay white `#FFFFFF` with a
  `#2B2118` outline, and a filled number MUST stay `#2B2118`.
- **FR-012**: Concentration and ritual badges MUST be parchment with a gold outline and dark text.

**Icons**

- **FR-013**: The tool MUST have one icon for weapons, one for each of the eight spell schools, one each
  for action, bonus action and reaction, and one each for concentration and ritual. Every icon MUST look
  different from the others in its group when printed in black and white.
- **FR-014**: The type line MUST start with the weapon icon or the spell's school icon, followed by the
  type line text.
- **FR-015**: The type line MUST put the action type's icon before its words, at the right. A spell with a longer
  casting time MUST show its casting time with no icon.
- **FR-016**: Concentration and ritual badges MUST show their icon before their word.
- **FR-017**: Icons MUST NOT replace any word. Every word on a card in step 5 MUST still be printed.
- **FR-018**: Icons in the type line MUST be about as tall as the text beside them, and
  MUST be included in fit checks, so a zone that overflows because of an icon is an error.

**Art zone**

- **FR-019**: A card with no art, a missing art file or a file that can't be read as a picture MUST show
  its type icon in the art zone: the weapon icon, or the spell's school icon. The icon MUST be centred,
  at least 12 mm tall and dark brown, with "Weapon" or "Spell" under it.
- **FR-020**: The warning for each of those three cases MUST say that the type icon is used instead.
- **FR-021**: A usable picture MUST fill the art zone as before, with no type icon.
- **FR-027**: On fronts, the art zone MUST be flat warm ivory `#FBF7EC`, over the parchment and its texture
  and under the picture or type icon, badges and gold outline. (Added on 2026-12-27 at the project owner's
  request, so that transparent pictures stand out from the card.)

**Output**

- **FR-022**: Every zone position, font, type size, text, circle, mirroring, rotation, offset and output
  rule from steps 1 to 5 MUST stay the same. (On 2026-12-27 the project owner later asked for a shorter
  title bar with only the name. The changed zones, name size and action words are in FR-001, FR-003 and
  FR-004 of the front and back specs, and take the place of this rule, FR-007 and FR-017 there.)
- **FR-023**: Picture backs, blank slots and the calibration deck MUST look exactly as before.
- **FR-024**: All icons and frame art MUST be original drawings bundled with the tool. A run MUST NOT
  need network access, and the same files and options MUST always give the same visible pages.
- **FR-025**: All six test cards MUST still fit, with no change to their card files.
- **FR-026**: The README MUST show what each icon means, and say that cards work in black and white.

### Key Entities

- **Frame**: the decoration shared by every front and rules back: border, parchment, gold rules and
  leaf corners. It holds no information.
- **Title bar colour**: steel for weapons, or one colour for each spell school, the same on a card's front
  and back.
- **Icon**: a small original drawing that repeats a word or colour on the card: card type, school,
  action type, concentration or ritual.
- **Type icon**: the weapon icon or a school icon, shown large in the art zone when a card has no usable
  picture.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All six test cards print with no errors and no change to their card files, and every
  front and back keeps its text and zone positions within 0.1 mm.
- **SC-002**: In the generated files, the border, parchment, art zone, gold and every title bar use exactly the
  colours in this spec.
- **SC-003**: White title bar text has a contrast ratio of at least 4.5:1 on all nine title bar
  colours, and body text at least 7:1 on parchment.
- **SC-004**: Someone shown a greyscale print of the test deck can name each card's type, school and
  action type within 10 seconds a card, using only the card.
- **SC-005**: No decoration is less than 0.5 mm from any text, circle or icon on any test card front or
  back.
- **SC-006**: Two runs of the same deck and options give the same visible pages.
- **SC-007**: A deck of 90 cards still finishes in under 30 seconds on an ordinary laptop.

SC-004 needs a person and a greyscale copy. Until someone does it, it is reported as not done. The
rendered fronts and backs are also checked by eye, as the constitution requires for a change to visible
card layout.

## Assumptions

- **Original icons**: the product spec asks for original frame art, so the icons are drawn for this
  project too, as simple shapes. This avoids a licence credit for an icon set. A licensed set could
  replace them later if its source is recorded.
- **Icons beside words**: icons repeat the words, so a new player who doesn't know them yet still has
  the words. This keeps the step 3 rule that meaning never depends on a picture alone.
- **Where the icons go**: the school or weapon icon goes on the type line, because that line already
  names the school or weapon category. The action icon goes beside the action words, at the right of the same
  line, so the title bar has room for long names.
- **Textured parchment**: the project owner asked for an aged-paper look. The texture is a saved
  picture, so every run and printer gets the same pixels, but it uses more ink than flat parchment and
  adds about 1.5 MB to each PDF. It is kept faint where text sits so the cards still read easily.
- **Decoration stays in the gaps**: zone positions and the 5 mm text margin are fixed, so gold rules sit
  in the 2 mm band inside the border and the 1 mm gaps between zones.
- **One icon for every weapon**: the type line already says melee or ranged, so weapons share one icon.
- **Backs have no school icon**: the back's title bar colour and the card name already match it to its
  front.
- **Art source stays open**: this step shows the type icon on every card without art, as the product
  spec's open decision says to do until an art source is chosen.
- **Physical print test**: the test from step 1 is still not done. This step changes how cards look but
  not page geometry, so it can go ahead, but no real cards are printed for use until that test passes.
- **Dependencies**: the project constitution v1.1.0, `docs/product-spec.md` and the specs of steps 1 to
  5. This spec replaces the step 3 rules that everything but art is dark on white (FR-002) and that the
  missing-art warning doesn't mention a type icon (FR-018), and the step 4 rule that rules backs are dark
  on white (FR-002).
