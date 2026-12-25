# Feature Specification: Print Layout and Calibration Deck

**Feature Branch**: `claude/loving-cerf-np1ynd`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Build step 1 from docs/product-spec.md: page layout, mirroring, the three PDFs and the calibration deck, using numbered boxes. Leave the other steps out."

This feature proves that double-sided sheets line up, before any card design starts. Every card
position holds a plain numbered box the size of a real card.

**In scope**: page sizes, the 3 × 3 grid, cut marks, sheet labels, mirroring for both flip settings,
back offset, backs order, the three PDFs and the calibration deck.

**Out of scope**: card and deck files, the schema and loader, card fronts and backs, circles, text
overflow checks, filled decks, frame art, icons and colours (build steps 2 to 6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print a test deck that lines up (Priority: P1)

Someone with a home printer makes the calibration deck and prints the fronts file. They reload the
paper by hand and print the backs file. They then hold each sheet up to the light to check that
every back is behind its own front.

**Why this priority**: if fronts and backs don't line up, no later card design is usable. The
constitution doesn't allow real cards to be printed for use until this test passes on paper.

**Independent Test**: make the calibration deck with default settings, print it in two passes on
plain paper, and compare the numbers on both sides of all 18 boxes.

**Acceptance Scenarios**:

1. **Given** no deck file, **When** the user asks for the calibration deck, **Then** they get a
   fronts PDF with 2 pages, a backs PDF with 2 pages and a combined PDF with 4 pages.
2. **Given** default settings, **When** page 1 of the fronts and backs files are compared, **Then**
   box 1 is top left on the front and top right on the back, and both are upright.
3. **Given** the combined file, **When** its pages are read in order, **Then** they are sheet 1
   front, sheet 1 back, sheet 2 front, sheet 2 back.
4. **Given** a two-pass print at 100% scale with the paper reloaded correctly, **When** a sheet is
   held to the light, **Then** each back number is behind the same front number and any drift is
   inside the 3 mm border.

---

### User Story 2 - Correct a printer that prints it wrong (Priority: P2)

The first test print is wrong in some way. The user recognises the fault from the sheet, changes one
setting or reloads the paper differently, and prints again until it lines up.

**Why this priority**: printers feed paper differently and most drift a little, so many users will
need at least one correction.

**Independent Test**: change each setting in turn, and check that the backs change as described and
the fronts don't change at all.

**Acceptance Scenarios**:

1. **Given** short-edge flip, **When** the calibration deck is made, **Then** the back of box 1 is
   at bottom left and rotated 180°.
2. **Given** reversed backs order, **When** the calibration deck is made, **Then** the backs file
   starts with sheet 2's back, and the fronts and combined files are the same as before.
3. **Given** a back offset of 1.5 mm right and 0.5 mm up, **When** the calibration deck is made,
   **Then** everything on each back page moves by that amount, as seen on the back page, and front
   pages don't move.
4. **Given** a printed sheet whose backs have drifted, **When** the user reads the millimetre
   scales, **Then** the sheet gives the horizontal and vertical offsets to add, including their
   signs.

---

### User Story 3 - Print on US Letter (Priority: P3)

A user with US Letter paper makes the same calibration deck for their paper size. The boxes stay
exactly card-sized and only the margins differ.

**Why this priority**: A4 is the default and proves the layout first. Letter reuses the same rules
but has a much tighter top and bottom margin.

**Independent Test**: make the calibration deck for Letter, and check the page size, box size and
margins in the files and on a printed sheet.

**Acceptance Scenarios**:

1. **Given** Letter paper, **When** the calibration deck is made, **Then** every page in all three
   files is 215.9 × 279.4 mm and every box is 63 × 88 mm.
2. **Given** Letter paper with either flip setting, **When** fronts and backs are compared, **Then**
   every back is behind its own front.

---

### Edge Cases

- **Part-filled last sheet**: unused positions are blank on both sides, and the used backs are still
  mirrored. With one box, its back is top right for long-edge flip and bottom left for short-edge.
- **Exact multiples of nine**: 9 and 18 boxes make 1 and 2 sheets, with no empty extra sheet.
- **No boxes**: a request for zero boxes is an error, not an empty PDF.
- **One sheet with reversed backs order**: the backs file is unchanged.
- **Settings combined**: paper size, flip, offset and backs order all work together.
- **Wrong option**: an unknown option, an unsupported value or an offset that isn't a number stops
  the run with a message naming the option and what it accepts.
- **Deck file requested**: deck files arrive in step 2, so the run stops and says so.
- **Files can't be written**: if any of the three PDFs can't be saved, such as when one is open in
  another program, none of that run's PDFs are left behind and earlier files are kept.

## Requirements *(mandatory)*

### Functional Requirements

**Page layout**

- **FR-001**: Pages MUST be portrait A4 (210 × 297 mm, the default) or US Letter
  (215.9 × 279.4 mm). Page width and height in the files MUST be within 0.2 mm of these sizes.
- **FR-002**: Each page MUST have a centred 3 × 3 grid of 63 × 88 mm positions with no gaps. The
  side and top margins are 10.5 and 16.5 mm on A4, and 13.45 and 7.7 mm on Letter.
- **FR-003**: Boxes MUST fill front positions left to right, then top to bottom, nine per sheet. The
  number of sheets is the number of boxes divided by nine, rounded up.
- **FR-004**: Every box MUST show its outline at card size, a line 3 mm inside the edge that marks
  the drift allowance, and its own number, with the same number on front and back. The number MUST
  show which way up the box is, including for 6 and 9.
- **FR-005**: Front pages MUST have 3 mm cut marks in the margins, at both ends of every grid line.
  They MUST NOT cross a card. Back pages MUST NOT have cut marks.
- **FR-006**: Every page MUST have a label in the margin giving its sheet number and side, such as
  "Sheet 2 back". It MUST be outside the cards and at least 5 mm from the paper edge before any back
  offset is applied.

**Mirroring**

- **FR-007**: With long-edge flip (the default), each back MUST be in the same row as its front, in
  the mirrored column, and upright.
- **FR-008**: With short-edge flip, each back MUST be in the mirrored row, in the same column, and
  rotated 180°.
- **FR-009**: Unused positions on a part-filled sheet MUST be blank on both sides, and FR-007 and
  FR-008 MUST still apply to the used ones.
- **FR-010**: Users MUST be able to move the backs horizontally and vertically by up to 5 mm in
  either direction, in steps as fine as 0.1 mm. Positive values move right and down, as seen on the
  back page. The default is 0. A larger offset is an error.
- **FR-011**: The offset MUST move everything on the back page together, including the label, and
  MUST NOT change front pages.

**Output files**

- **FR-012**: Every successful run MUST write three PDFs: fronts, backs, and a combined file that
  alternates front and back for each sheet.
- **FR-013**: A page MUST look the same in the combined file as in the fronts or backs file.
- **FR-014**: Users MUST be able to reverse the backs file so that its last sheet comes first. This
  MUST NOT change the fronts file, the combined file or any sheet label.
- **FR-015**: Users MUST be able to choose the combined file's path. The other two MUST use the same
  path with `-fronts` and `-backs` before the extension. The calibration deck's default is
  `out/calibration.pdf`. Missing folders MUST be created, and earlier files with these names
  replaced.

**Calibration deck**

- **FR-016**: Users MUST be able to make the calibration deck without a deck file. It MUST have two
  full sheets, with boxes numbered 1 to 18.
- **FR-017**: Every calibration page MUST have an arrow pointing to the top of that page. On a
  correct print, the front and back arrows point to the same end of the paper with long-edge flip
  and to opposite ends with short-edge flip.
- **FR-018**: Every calibration sheet MUST have horizontal and vertical millimetre scales that let
  the user read the back's drift to the nearest 0.5 mm, up to at least 5 mm each way. The scales
  MUST be labelled with the signed amount to add to the current offset.
- **FR-019**: Paper size, flip, back offset and backs order MUST all work with the calibration deck,
  so that a correction can be checked by printing the deck again.

**Errors and repeatability**

- **FR-020**: Every invalid request MUST be rejected before anything is written, with a non-zero exit
  code and a message naming the option and its accepted values.
- **FR-021**: A failed run MUST leave no new PDF, not even some of the three, and MUST keep any
  earlier files.
- **FR-022**: The same options MUST always produce the same visible pages, and a run MUST NOT need
  network access.

**Guidance**

- **FR-023**: The README MUST explain how to make the calibration deck, print it in two passes at
  100% scale, and fix each fault in the product spec's test result table.

### Key Entities

- **Numbered box**: stands in for one card. It has a number and is printed once on a front page and
  once on a back page.
- **Sheet**: one piece of paper with up to nine boxes. It has a sheet number, a front and a back.
- **Position**: one of the nine places on a page, given by row and column. Each front position has
  one matching back position for each flip setting.
- **Print settings**: paper size, flip edge, horizontal and vertical back offset, and backs order.
- **Calibration deck**: the fixed two-sheet set of 18 boxes, with arrows and millimetre scales.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a two-pass manual print of the calibration deck, all 18 backs are behind their own
  fronts and drift is under 3 mm, after corrections if needed.
- **SC-002**: A printed box measures 63 × 88 mm, within 0.5 mm, when printed at 100% scale.
- **SC-003**: Decks of 1, 9, 10 and 18 boxes make 2, 2, 4 and 4 combined pages, and 1, 1, 2 and 2
  pages in each split file.
- **SC-004**: For both paper sizes and both flip settings, including part-filled sheets, every back
  in the generated files is within 0.1 mm of its correct position when the offset is 0.
- **SC-005**: Someone who hasn't used the tool can identify a wrong reload, a wrong sheet order or
  drift from the printed sheets and the README alone, and choose the right fix.
- **SC-006**: For a printer with steady drift of up to 5 mm, one correction read from the sheet
  brings the next print's drift to 1 mm or less.
- **SC-007**: No invalid request leaves a new PDF behind.

SC-001, SC-002, SC-005 and SC-006 need a real printer. Until someone does them, they are reported as
not done, and no real cards are printed for use. Card design (build step 3) can start before then.

## Assumptions

- **Calibration is the only deck users can make in this step.** Decks of other sizes, such as 1 or
  10 boxes, are checked by automated tests. A temporary option for them would be dropped in step 2,
  when deck files arrive.
- **Page size tolerance**: the print method the constitution requires was measured making A4 pages
  209.89 × 297.01 mm. The 0.2 mm tolerance allows for that rounding, which is far smaller than
  printer drift.
- **Plain boxes**: boxes are black outlines with no fill, to save ink. The final border colour
  arrives with the card design.
- **Offset limit**: 5 mm keeps the grid on the page for both paper sizes. A printer that drifts
  further has a paper feed problem that an offset shouldn't hide.
- **Label and offset**: drift shifts the whole page, so the correction does too. This also keeps the
  label off the cards.
- **Cut marks on part-filled sheets**: all marks are printed, because they sit in the margins and
  the cuts are the same.
- **Printer margins**: Letter cut marks end 4.7 mm from the top and bottom edges. Some printers can't
  print that close, so a mark may be faint or missing. The boxes themselves are unaffected on
  printers with margins of 7.7 mm or less.
- **Printer settings**: the user can print at 100% scale and choose the matching flip edge if they
  use automatic duplex.
- **Dependencies**: the project constitution v1.1.0 and `docs/product-spec.md`.
