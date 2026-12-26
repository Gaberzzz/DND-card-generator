# Feature Specification: Mini Cards, Sixteen per Sheet

**Feature Branch**: `claude/optimistic-shannon-rk2i5h`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "add the ability to also output the cards in 4 columns, not just 3."
Clarified with the user: they meant 4 rows, and chose smaller cards made by scaling the whole card to
75% (about 47 × 66 mm). After seeing a 3 × 4 sheet, they asked for 4 columns too, since four mini cards
fit across the page: a 4 × 4 grid.

Four rows of full-size 88 mm cards need 352 mm, which is taller than A4 (297 mm) or US Letter
(279.4 mm). This feature adds a second card size, **mini**, that is the standard card shrunk evenly to
75%. Sixteen mini cards fit on one sheet in 4 columns and 4 rows. The standard 63 × 88 mm card, nine to
a sheet, stays the default and doesn't change.

**In scope**: a choice between standard and mini cards for a run, the 4 × 4 page layout for mini cards
on A4 and Letter, its mirroring for both flip settings, the three PDFs, sheet labels, cut marks, back
offset, backs order and the calibration deck in the mini layout.

**Out of scope**: any other card size or grid, mixing sizes in one run, a separate mini design or
layout, landscape pages, and per-deck size settings in the deck file.

**Constitution**: amendment 1.2.0 (2026-12-26), with the 1.2.1 layout correction, allows the mini size, with its 2.25 mm border,
3.75 mm text inset, 5.25 pt body text and 4.5 pt labels. Standard cards keep every earlier limit.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print sixteen mini cards per sheet (Priority: P1)

A player wants a smaller, cheaper deck to keep on the table. They make their deck in the mini size and
get the same three PDFs, now with sixteen cards on each sheet in 4 columns and 4 rows. Every card looks
exactly like its standard version, only smaller.

**Why this priority**: this is the whole request. Without it the feature delivers nothing.

**Independent Test**: make a 17-card deck in mini size on A4, and check the page count, page size, card
size, card positions and that each card matches its standard version scaled to 75%.

**Acceptance Scenarios**:

1. **Given** a deck of 17 cards and the mini size, **When** the PDFs are made, **Then** the fronts and
   backs files have 2 pages each, the combined file has 4, and the first sheet holds cards 1 to 16.
2. **Given** the mini size on A4, **When** a front page is read, **Then** the page is 210 × 297 mm, every
   card is 47.25 × 66 mm, and the cards sit in 4 columns and 4 rows with no gaps, centred on the page.
3. **Given** the same deck in standard and mini size, **When** one card's front is compared, **Then** the
   mini card shows the same text, art, circles and colours in the same places, at 75% of the size.
4. **Given** no size is chosen, **When** the PDFs are made, **Then** the output is exactly the standard
   3 × 3 output from before this feature.

---

### User Story 2 - Mini backs line up when printed double-sided (Priority: P1)

The player prints the mini fronts, reloads the paper and prints the mini backs. Every back lands behind
its own front, for both flip settings and on a part-filled last sheet.

**Why this priority**: the constitution puts print alignment first. A mini deck whose backs don't line
up is unusable.

**Independent Test**: make the mini calibration deck with each flip setting, and check the back position
and rotation of every box in the PDFs; then print it in two passes and hold it to the light.

**Acceptance Scenarios**:

1. **Given** long-edge flip, **When** a mini sheet is made, **Then** card 1's back is top right and
   upright, and each back sits in the same row with its column mirrored.
2. **Given** short-edge flip, **When** a mini sheet is made, **Then** card 1's back is bottom left and
   rotated 180°, and each back sits in the same column with its row mirrored across all four rows.
3. **Given** the mini size and no deck, **When** the calibration deck is made, **Then** it has two full
   sheets with boxes numbered 1 to 32, with the usual arrows and millimetre scales.
4. **Given** a back offset or reversed backs order, **When** mini PDFs are made, **Then** they behave
   exactly as they do for standard cards.

---

### User Story 3 - Mini cards on US Letter (Priority: P2)

A player with Letter paper makes the same mini deck. The cards and grid stay the same size; only the
margins change.

**Why this priority**: A4 is the default. Letter is the tighter page, so it sets the card height, and it
must still have room for the sheet label and cut marks.

**Independent Test**: make the mini calibration deck on Letter and check page size, card size, margins,
label and cut mark placement.

**Acceptance Scenarios**:

1. **Given** the mini size on Letter, **When** the PDFs are made, **Then** every page is
   215.9 × 279.4 mm, every card is 47.25 × 66 mm, and the side and top margins are 13.45 mm and 7.7 mm.
2. **Given** the mini size on Letter, **When** a page is read, **Then** the sheet label and cut marks are
   in the margins and touch no card.

---

### Edge Cases

- **Part-filled last sheet**: unused positions stay blank on both sides, and the mirroring still applies.
  A single leftover card has its back top right with long-edge flip and bottom left with short-edge.
- **Exact multiples of sixteen**: 16 and 32 cards make exactly 1 and 2 sheets, with no empty extra sheet.
- **Largest deck**: the existing 900-card limit stays, which is 57 mini sheets.
- **Text that fits a standard card**: because the whole card shrinks evenly, a card that fits as standard
  also fits as mini, and a card that overflows as standard also overflows as mini, with the overflow
  reported in millimetres on the mini card.
- **Picture backs**: a deck with a shared picture back uses the same picture, filling the mini card's
  inside area.
- **Art resolution**: art that is at least 300 dpi on a standard card is sharper still on a mini card, so
  the existing art warnings stay as they are.
- **Unknown size**: any size other than standard or mini is rejected before anything is written, naming
  the option and its accepted values.

## Requirements *(mandatory)*

### Functional Requirements

**Choosing the size**

- **FR-001**: Users MUST be able to choose the card size for a run: `standard` or `mini`. The default
  MUST be `standard`.
- **FR-002**: With `standard`, every output MUST be unchanged by this feature, page for page.
- **FR-003**: The size choice MUST apply to the whole run: every card, page and file in it.

**Mini card**

- **FR-004**: A mini card MUST be the standard card scaled evenly to 75%: 47.25 × 66 mm, with every zone,
  border, text size, circle, icon and picture at 75% of its standard size and in the same relative place.
- **FR-005**: The mini card's border MUST be 2.25 mm in the same shared colour, and text MUST stay at
  least 3.75 mm from the card edge.
- **FR-006**: On a mini card, body text MUST be at least 5.25 pt and labels at least 4.5 pt. Text MUST
  NOT shrink any further to fit.
- **FR-007**: Overflow, validation errors and warnings MUST work for mini cards as they do for standard
  ones, and a mini run with any error MUST write no PDF.

**Mini page layout**

- **FR-008**: Mini sheets MUST hold up to 16 cards in 4 columns and 4 rows with no gaps, as a
  189 × 264 mm grid centred on the page, the same size as the standard grid.
- **FR-009**: Mini margins MUST be 10.5 mm at the sides and 16.5 mm at top and bottom on A4, and
  13.45 mm at the sides and 7.7 mm at top and bottom on Letter, the same as for standard cards.
- **FR-010**: A mini deck of N cards MUST need `ceil(N / 16)` sheets.
- **FR-011**: Cards MUST fill a mini sheet left to right, then top to bottom, from the top left.
- **FR-012**: Mini backs MUST follow the same position rules with 4 columns and 4 rows: with long-edge
  flip, the same row and column `3 - col`, upright; with short-edge flip, row `3 - row` and the same column, rotated 180°.
- **FR-013**: Mirroring and placement for both sizes MUST come from the one shared placement logic that
  every output uses.
- **FR-014**: Sheet labels, cut marks, back offset, backs order, file names and the three PDFs MUST work
  for mini cards exactly as for standard cards, with labels and cut marks in the margins, never on a card.

**Calibration deck**

- **FR-015**: With the mini size, the calibration deck MUST have two full mini sheets of numbered boxes,
  1 to 32, the size of a mini card, with the arrows and millimetre scales of the standard deck. The
  arrow and the scales MUST each sit inside one box, clear of the box's own words.

**Documentation**

- **FR-016**: The README MUST say how to choose mini cards, that they print sixteen to a sheet, and that
  the mini layout needs its own two-pass test print before mini cards are printed for use.
- **FR-017**: The product spec MUST describe the mini size, its dimensions, its sheet count and its
  option.

### Key Entities

- **Card size**: standard (63 × 88 mm, 3 × 3, nine per sheet) or mini (47.25 × 66 mm, 4 × 4, sixteen per
  sheet). It sets the card dimensions, the grid, the margins and the number of cards per sheet.
- **Sheet**: one piece of paper with up to nine standard or sixteen mini cards, with a front and a back.
- **Position**: one of the nine or sixteen places on a page, given by row and column, with one matching
  back position for each flip setting.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Mini decks of 1, 16, 17 and 32 cards make 2, 2, 4 and 4 combined pages, and 1, 1, 2 and 2
  pages in each split file.
- **SC-002**: Every mini page is A4 or Letter within 0.2 mm, and every mini card measures 47.25 × 66 mm
  within 0.2 mm in the PDF and within 0.5 mm when printed at 100% scale.
- **SC-003**: For both flip settings and both paper sizes, every mini back is behind its own front in the
  generated files, including on a part-filled last sheet.
- **SC-004**: Standard-size output is page for page the same as before this feature.
- **SC-005**: In a two-pass manual print of the mini calibration deck, all 32 backs are behind their own
  fronts with drift inside the 2.25 mm border. Until someone does this print, it is reported as not done.
- **SC-006**: A person reading a printed mini test card can read its name, rolls and body text at arm's
  length on the table. Until someone checks this on paper, it is reported as not done.

## Assumptions

- "4 columns" first turned out to mean 4 rows. Full-size cards can't fit 4 rows on A4 or Letter, so the
  user chose a smaller card. Four mini cards are 189 mm wide, the width of three standard cards, so mini
  sheets use 4 columns as well.
- The mini card is the standard card scaled to 75%, not a new design, so it needs no new frame art and no
  second layout to maintain. 75% is the largest even scale that fits 4 rows on Letter with the existing
  7.7 mm top and bottom margin.
- The size is chosen per run on the command line, not stored in the deck file, like paper size and flip.
- Because the scale is even, overflow results are the same for both sizes, so no card needs shorter
  wording to print as mini.
- Existing art resolution warnings are kept as they are, since a smaller card only raises the dpi.
- Sixteen-card sheets save paper: a 36-card deck needs 3 mini sheets instead of 4 standard ones.

## Dependencies

- **Constitution amendment (approved as 1.2.0 on 2026-12-26)**: Principle I fixes cards at 63 × 88 mm with a
  3 mm border and text at least 5 mm from the edge, and Principle III sets body text at 7 pt and labels at
  6 pt. A mini card has a 2.25 mm border, a 3.75 mm text inset, 5.25 pt body text and 4.5 pt labels. The
  amendment allows a mini size scaled from the standard card, with these smaller limits, while
  keeping 63 × 88 mm as the standard. It is a MINOR version, since it widens guidance without
  removing a principle. The project owner approved it.
- **Physical test print**: the mini layout changes page geometry, so it needs its own two-sheet manual
  double-sided test print before mini cards are printed for use. With no printer available, this is
  reported as not done.
