---

description: "Task list for high fantasy frame art, icons and colours"
---

# Tasks: High Fantasy Frame Art, Icons and Colours

**Input**: Design documents from `/specs/006-high-fantasy-style/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/icons.md, contracts/cli.md,
quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for placement and
validation, PDF tests that inspect the generated files, and SC-001, SC-002, SC-003 and SC-005 can only be
shown from the colour table and the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "Icon contract" is `contracts/icons.md`, "command contract" is `contracts/cli.md`, and "research N" is
  section N of `research.md`, all in `specs/006-high-fantasy-style/`.
- Millimetres are from a card's top left corner. A front on an A4 page starts at `corner(slot)` from
  `tests/helpers/check-card.ts`.
- Test card schools: Fire Bolt, Burning Hands and Magic Missile are evocation (`#A3341F`); Cure Wounds is
  abjuration (`#2F5D8A`). Longsword and Shortbow are weapons (`#4F5B66`). All take an action.

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass (`package.json` doesn't change). Outside the repository, save copies of the PDFs from `npm run cards -- --calibrate`, `npm run cards -- --deck decks/test-cards.json` and `npm run cards -- --deck decks/starter-wizard.json`, to compare with in T030
- [X] T002 Create the folder `assets/icons/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the colour table, the frame drawing, scoped page CSS and a PDF reader that tells icons from
circles. Every story draws on these.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T003 [P] Create `src/templates/frame.ts` with the colour table from `data-model.md`: `BORDER` `#3A2A1C`, `PARCHMENT` `#F6ECD4`, `GOLD` `#B08D3C`, `INK` `#2B2118`, `WHITE` `#FFFFFF`, and `BAR_COLOURS` keyed `weapon` `#4F5B66`, `abjuration` `#2F5D8A`, `conjuration` `#7A5C14`, `divination` `#3F6672`, `enchantment` `#9A3F6B`, `evocation` `#A3341F`, `illusion` `#6A4A94`, `necromancy` `#3F5B3A`, `transmutation` `#7A4A22`. Export a `BarKey` type (`"weapon"` or a school from `src/schema.ts`) and `barKey(card: Card): BarKey`. Move `BORDER` (3 mm) and `BORDER_COLOUR` out of `src/templates/card.ts` into this file, and make `card.ts` import them
- [X] T004 [P] Write `tests/frame.test.ts`, without a browser: `BAR_COLOURS` has exactly the nine keys and colours above; `barKey` gives `weapon` for both test weapons, `evocation` for Fire Bolt, Burning Hands and Magic Missile and `abjuration` for Cure Wounds; with a WCAG 2 contrast function written in the test, white on every bar colour is at least 4.5:1 and `INK` on `PARCHMENT` at least 7:1 (SC-003)
- [X] T005 In `src/render.ts`, narrow the page style `path { fill: none; stroke: #000; stroke-width: 0.2; }` in `buildDocument` so it only applies to the page's own cut marks, arrows and scales (research 7): give those shapes a class in `src/pages.ts`, or wrap them in a group with one, and change the selector to match. The calibration and mark tests (`tests/pdf-marks.test.ts`, `tests/pdf-scales.test.ts`, `tests/pdf-corrections.test.ts`, `tests/pdf-letter.test.ts`) must pass unchanged
- [X] T006 In `tests/helpers/read-pdf.ts`, count a stroked shape with curves as a circle only when its box is round (width and height within 0.2 mm) and at least 8 mm across; record any other curved stroke in a new `curves: Box[]` list on `PdfPage`, and record the colour of every stroke in a new `strokes: (Box & { colour: string; width: number })[]` list, reading `setStrokeRGBColor` the same way fills are read. Existing tests must pass unchanged
- [X] T007 In `src/templates/frame.ts`, export `drawFrame(kind: "front" | "back", bar: BarKey): { under: string; over: string }`, SVG in millimetres following the table in research 2: parchment `PARCHMENT` filling 3–60 × 3–85 mm; the title bar fill `BAR_COLOURS[bar]` from 4 to 13 mm down and between the gold rule's sides; a `GOLD` rectangle stroke 0.3 mm wide centred 4 mm in from each edge; one original leaf shape, filled `GOLD`, in each corner, each inside the square 3.3–4.5 mm in from both edges (mirror one drawing for the four corners); separators of 0.15 mm `GOLD` across the inside of the gold rule at 44.5, 61.5 and 78.5 mm on fronts, and only at 78.5 mm on backs. `over` is the art zone outline, a 0.2 mm `GOLD` stroke around 5–58 × 14–38 mm, on fronts only, and empty on backs. Every shape sets its own `fill` and `stroke`
- [X] T008 In `src/templates/card.ts`, change `frame(html, inside)` to take the drawing from T007: draw the border, then `under`, then the HTML in its `foreignObject`, then `over`. Keep a plain version for `drawPictureBack`, which keeps only the border colour behind the picture exactly as now (FR-023). `drawFront` and `drawRulesBack` pass `"front"`/`"back"` and the card's bar key; until T012 and T013 add the key to the descriptions, compute it from the card where they are called in `src/render.ts`. Remove `border: 2px solid #2B2118` from `.art` in `src/templates/card.css`, because the outline is now drawn by the frame
- [X] T009 Add to `tests/frame.test.ts`: `drawFrame("front", "weapon").under` contains the parchment, the steel fill and the gold rule with the exact colours; every leaf's points lie inside 3.3–4.5 mm from both edges of its corner; `drawFrame("back", …)` has one separator and an empty `over`

**Checkpoint**: type checks and all existing tests pass, except the badge-on-white check in
`tests/art.test.ts`, which T021 changes. Cards now have parchment, gold and coloured title bars, with dark
title text.

---

## Phase 3: User Story 1 - Print cards that look like a spellbook (Priority: P1) 🎯 MVP

**Goal**: every front and rules back has the parchment body, gold rule with leaf corners, gold
separators, art outline and its title bar colour with white text, and nothing else moves.

**Independent Test**: run `npm run cards -- --deck decks/test-cards.json` and compare each front and back
with spec FR-001 to FR-012.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [X] T010 [P] [US1] Create `tests/pdf-style.test.ts` with `printCards(TEST_CARDS)` from `tests/helpers/print-cards.ts`, reading the fronts and backs PDFs: inside every card, a `#3a2a1c` fill covers the card and a `#f6ecd4` fill covers 3–60 × 3–85 mm; the title bar fill of slots 0–1 is `#4f5b66`, of slots 2, 3 and 5 `#a3341f` and of slot 4 `#2f5d8a`, on fronts and on the matching mirrored backs (long-edge flip: back column `2 - col`); the bar covers 4–13 mm down, within 0.1 mm; there is a `#b08d3c` stroke 0.3 mm wide around the card body at 4 mm; fronts have three `#b08d3c` separators at 44.5, 61.5 and 78.5 mm and backs one at 78.5 mm; each front has a `#b08d3c` outline around the art zone; every name and action text in a title bar is white (read the text colour from the PDF; add `colour` to `PdfText` in `tests/helpers/read-pdf.ts` if needed)
- [X] T011 [P] [US1] Add to `tests/pdf-style.test.ts`: for the test deck and `decks/starter-wizard.json` (filled), the position of every text item and every circle matches the step 5 output within 0.1 mm (SC-001, FR-022). Compute step 5's positions from the existing expectations in `tests/helpers/check-card.ts`, `tests/helpers/test-fronts.ts` and `tests/pdf-backs.test.ts`, not from saved files; circles stay `#ffffff` with a `#2b2118` outline, and filled numbers stay `#2b2118`

### Implementation for User Story 1

- [X] T012 [US1] In `src/front.ts`, add `look: { bar: BarKey; typeIcon: IconName; actionIcon?: IconName }` to `Front`, filled by `describeFront` as in `data-model.md` ("Front description"): `bar` and `typeIcon` are `"weapon"` or the spell's school, and `actionIcon` is `"action"`, `"bonus"` or `"reaction"` from `actionType`, "left out for a longer casting time". Define `IconName` as the 14 names in the icon contract, in `src/icons.ts` if it already exists, or in `src/front.ts` for now. Update the expected objects in `tests/front.test.ts`
- [X] T013 [P] [US1] In `src/back.ts`, add `bar: BarKey` to `Back`, the same key as the front (FR-010). Update `tests/back.test.ts`
- [X] T014 [US1] In `src/fit.ts`, make `findMissingCharacters` leave `look` out of the words it checks, because it holds no printed words (data model). Check that `tests/fit.test.ts` still passes
- [X] T015 [US1] In `src/templates/card.ts`, use `front.look.bar` and `back.bar` for the frame, replacing the computed keys from T008 in `src/render.ts`. In `src/templates/card.css`, make `.title` text white on both sides; body text stays `#2B2118`
- [X] T016 [US1] Change badges to parchment `#F6ECD4` with a 0.2 mm `#B08D3C` outline and dark text, placed 1 mm in from the art zone's top left corner, in `src/templates/card.css` (FR-012, research 6)

**Checkpoint**: T010 and T011 pass. The test deck has the full frame and colours, with words where icons
will go.

---

## Phase 4: User Story 2 - Tell cards apart without colour (Priority: P2)

**Goal**: the type line, title bar and badges show original icons that repeat their words, so the cards
work in black and white.

**Independent Test**: print the test deck in greyscale and name each card's type, school and action type
from the icons and words alone.

### Tests for User Story 2

- [X] T017 [P] [US2] Create `tests/icons.test.ts`, without a browser: every name in the icon contract has a file in `assets/icons/` and no other file is there; each has one `<svg>` with `viewBox="0 0 24 24"`, only the shape elements the contract allows, and every `fill` and `stroke` `currentColor` or `none`; no two icons have the same shapes. Write broken copies in a temporary folder and check that the loader from T019 rejects each with the path and the rule broken: missing file, not SVG, wrong view box, `text`, `image`, `use`, an `href`, `style`, `script`, an `on…` attribute, and a fixed colour such as `fill="#000"`
- [X] T018 [P] [US2] Add to `tests/pdf-style.test.ts`: on each test front, a filled shape coloured `#ffffff`, about 3 mm tall (2.5–3.5 mm), sits before the action word in the title bar; a filled shape coloured `#2b2118`, about 3 mm tall, sits before the type line text, 0.5–1.5 mm from it; the two weapons' type line icons are drawn identically, and so are the three evocation spells', but Cure Wounds' differs. With Fire Bolt changed to `concentration: true, ritual: true`, each badge has a `#2b2118` icon about 2.5 mm tall before its word. With a spell using `castingTime: "1 minute"` and no `actionType`, the title bar has no white icon

### Implementation for User Story 2

- [X] T019 [US2] Create `src/icons.ts`: export `ICON_NAMES` (the 14 names in the icon contract) and `IconName`; read every `assets/icons/<name>.svg` once, synchronously, when the module is first imported, resolving the folder from `import.meta.url`; check each against the icon contract's rules and throw one `Error` with the message `assets/icons/<name>.svg: <what is wrong>. Fix the icon, then try again.` (command contract, "New error"); export `drawIcon(name: IconName, className: string): string`, an inline `<svg class="icon …" viewBox="0 0 24 24" aria-hidden="true">` holding the file's shapes. Move `IconName` here from `src/front.ts` if T012 put it there
- [X] T020 [P] [US2] Draw the 14 original icons as `assets/icons/<name>.svg`, following the icon contract: `weapon`; the eight schools `abjuration`, `conjuration`, `divination`, `enchantment`, `evocation`, `illusion`, `necromancy`, `transmutation`; `action`, `bonus`, `reaction`; `concentration`, `ritual`. Use filled shapes where possible. Simple, bold shapes that differ from each other in their group at 3 mm, in black and white. No shape copied from an existing game or icon set
- [X] T021 [US2] In `src/templates/card.ts` and `src/templates/card.css`: put `drawIcon(front.look.actionIcon)` before the words on the action's last line in the title bar, 3 mm tall and white; put `drawIcon(front.look.typeIcon)` before the type line text, 3 mm tall and `#2B2118`; put the `concentration` or `ritual` icon before each badge word, 2.5 mm tall. Use a 0.8 mm gap between an icon and its words (research 6), and keep each icon inside the zone's `.cell`, so the fit check measures it (FR-018). Change the check in `tests/art.test.ts` from "on white" to "on parchment" (`#f6ecd4`)
- [X] T022 [US2] In `src/cli.ts`, make sure an error thrown by `src/icons.ts` is printed as `Error: <message>` with exit code 1 and no PDF, with or without `--deck`. Add a test to `tests/cli.test.ts` that runs the command with a broken icon. `makeProject` in `tests/helpers/project.ts` copies only `cards` and `decks`, and icons are found from `src/icons.ts`'s own location, so the test also copies `src` and `assets` into the temporary folder, links `node_modules` there, breaks one icon's view box, and runs `node src/cli.ts --calibrate` from that folder
- [X] T023 [P] [US2] Add to `tests/fit.test.ts`: a type line that fits on its own but overflows once the icon is added is an error for `front type line`, naming `typeLine`; a spell whose action line overflows with its icon is an error for `front title bar`

**Checkpoint**: T017, T018 and T023 pass. Every front shows its icons in colour and in greyscale.

---

## Phase 5: User Story 3 - See the type icon when there's no art (Priority: P3)

**Goal**: a card with no usable art shows its type icon, large and centred, with its word under it, and the
warning says so.

**Independent Test**: run one card with no art, one with a missing file and one with a usable picture, and
compare art zones and warnings.

### Tests for User Story 3

- [X] T024 [P] [US3] Change `tests/load.test.ts` (around the current "Weapon"/"Spell" warning checks) to expect `…, so the front shows the type icon and "Weapon" instead.` and the same with `"Spell"`, for no art, a missing file and an unreadable file (command contract, "Changed warning")
- [X] T025 [P] [US3] Add to `tests/art.test.ts`: a weapon with no art has a `#2b2118` filled shape at least 12 mm tall, centred in the art zone within 0.5 mm across, with "Weapon" under it; a spell with no art shows its school's icon the same way with "Spell"; a card with a usable picture has no type icon in its art zone, and the gold art outline is drawn over the picture (the outline comes after the picture in the PDF)

### Implementation for User Story 3

- [X] T026 [US3] In `src/load.ts`, change the missing-art warning to `${art.reason}, so the front shows the type icon and "${artLabel(type)}" instead.` (FR-020)
- [X] T027 [US3] In `src/templates/card.ts` and `src/templates/card.css`, when there is no picture, draw `drawIcon(front.look.typeIcon)` 14 mm tall in `#2B2118`, centred in the art zone, with `front.artLabel` under it (FR-019, research 6). A usable picture fills the art zone as before, with no type icon (FR-021)

**Checkpoint**: T024 and T025 pass. All three stories work.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T028 [P] Add to `tests/pdf-style.test.ts`: on every test front and back, no gold stroke, leaf or separator comes within 0.5 mm of any text's em box (baseline − 0.8 × size to baseline + 0.2 × size, across its width), circle or icon (SC-005, research 2). Also check the starter wizard deck
- [X] T029 [P] Add to `tests/pdf-style.test.ts`: a deck with `"back": "art"` has backs with only `#3a2a1c` behind the picture and no gold or parchment (FR-023); blank slots on a part-filled sheet have no fills or strokes; short-edge flip rotates a back's frame with its text; `--back-dx 2` moves a back's frame with its text; two renders of the test deck give the same fills, strokes and texts (SC-006)
- [X] T030 Compare the saved PDFs from T001 with new ones: the calibration deck is unchanged, and text and circle positions are the same in the test deck and the starter wizard deck
- [X] T031 [P] Update `README.md`: add a section after "Read a card" with the icon key from the icon contract, showing each icon with `<img src="assets/icons/<name>.svg" width="24">`; describe the title bar colours with their schools; say that cards work in black and white; change the "Add art" section to say a card without art shows its type icon
- [X] T032 [P] Update `docs/product-spec.md` only if the work changed a decision in it, and say so in the commit; otherwise leave it
- [X] T033 Run `npm run typecheck` and `npm test`; both must pass
- [X] T034 Time `npm run cards` on a 90-card deck (15 copies of each test card) and check that it finishes in under 30 seconds (SC-007)
- [X] T035 Follow `quickstart.md` steps 2–6. Look at the rendered fronts and backs in colour and in greyscale (`pdftoppm -gray`), as constitution gate 5 requires, and check the points in its step 3 and step 4. Report SC-004 (someone new to the game naming type, school and action type from a greyscale print) and the step 1 physical print test as **not done** unless someone has done them

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: depends on Setup; blocks every story
- **User Story 1 (Phase 3)**: depends on Phase 2
- **User Story 2 (Phase 4)**: depends on Phase 2, and on T012 for `look`
- **User Story 3 (Phase 5)**: depends on T019, T020 and T012, for the icons and `look.typeIcon`
- **Polish (Phase 6)**: depends on all stories

### User Story Dependencies

- **US1**: on its own after Phase 2
- **US2**: needs `look` from US1 (T012); otherwise independent
- **US3**: needs the icon module and files from US2 (T019, T020)

### Within Each User Story

- Tests first, and they fail before implementation
- Descriptions (`front.ts`, `back.ts`) before the template
- Template before CSS fine-tuning
- Finish the story's checkpoint before moving on

### Parallel Opportunities

- T003 and T004 together; T006 alongside T003–T005
- T010 and T011 together, then T013 alongside T012
- T017, T018, T020 and T023 together
- T024 and T025 together
- T028, T029, T031 and T032 together

---

## Parallel Example: User Story 2

```bash
# Tests and icon drawings, all in different files:
Task: "T017 Create tests/icons.test.ts"
Task: "T018 Add icon checks to tests/pdf-style.test.ts"
Task: "T020 Draw the 14 icons in assets/icons/"
Task: "T023 Add icon overflow checks to tests/fit.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2
2. Complete Phase 3: the frame and colours
3. **Stop and check**: run the test deck and look at it; text and circles must not have moved

### Incremental Delivery

1. Frame and colours (US1): cards look finished in colour
2. Icons (US2): cards work in black and white
3. Type icon (US3): cards without art look finished
4. Polish: clearance, unchanged parts, README, timing, and the visual checks

### Parallel Team Strategy

One person on the frame (T007–T009, US1) while another draws the icons (T020) and writes the icon loader
(T019), which only needs the icon contract.

---

## Notes

- **How the work differed from these tasks**: T011 compares positions with
  `tests/fixtures/step5-positions.json`, read once from the step 5 PDFs, because the existing expectations
  don't hold positions to 0.1 mm. Small icons are 2.6 mm, not 3 mm, so they don't make a line taller
  (research 6), and T018's size checks measure each icon's drawn shape, which is smaller than its box.
  T025 checks that the gold outline is there around a picture, and the template draws it after the
  picture. The PDF reader also had to read even-odd fills, which three icons use.
- [P] tasks touch different files and don't depend on unfinished tasks
- Commit after each task or checkpoint
- The physical print test from step 1 and SC-004 stay **not done** until a person does them
