---

description: "Task list for the card back template"
---

# Tasks: Card Back Template

**Input**: Design documents from `/specs/004-card-back-template/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli.md, contracts/card-back.md,
quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for placement, page
order and validation, and SC-003, SC-005 and SC-007 can only be shown by reading the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "Back contract" is `contracts/card-back.md` and "command contract" is `contracts/cli.md`, both in
  `specs/004-card-back-template/`.

---

## Phase 1: Setup

- [ ] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass (`package.json` doesn't change). Outside the repository, save copies of the PDFs from `npm run cards -- --calibrate` and `npm run cards -- --deck decks/test-cards.json`, to compare with in T025

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: let tests check a back at any position, either way up

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [ ] T002 Add `checkBack` and a `BACK_ZONES` table to `tests/helpers/check-card.ts`. Write the numbers from the back contract out again, so that a mistake in the CSS can't hide: `back title bar` 5–13 mm, `back rules` 14–78 mm and `back footer` 79–83 mm, all from 5 to 58 mm across. Given a page, a card's corner and its rotation (0° or 180°), it checks that the name is 10 pt, rules are 7 pt and the ID is 6 pt; that each expected text is in its zone; that no text is under 5 mm from the card edge; that there are no circles; and that the border is right, using the existing `checkBorder`. For 180°, turn each text's position around the card's centre first. `checkFront` and its results must stay the same

**Checkpoint**: existing tests still pass

---

## Phase 3: User Story 1 - Read the full rules on the back (Priority: P1) 🎯 MVP

**Goal**: `npm run cards -- --deck decks/test-cards.json` saves three PDFs whose backs hold the full rules.

**Independent Test**: run that command, and compare each back with its card file and the back contract.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [ ] T003 [P] [US1] Write `tests/back.test.ts` for the wording of a back, without a browser: the parts in order (`rules`, `scaling`, `components`, `mastery`); the headings "At higher levels" and "Only if you have Weapon Mastery"; mastery written as "Sap: On a hit, …"; every row of the components table in the back contract, plus all three components together; a weapon without mastery and a spell without scaling, which leave the heading out; line breaks kept. Check all six test cards in full
- [ ] T004 [P] [US1] Write `tests/pdf-backs.test.ts` using T002: the six test cards' backs in their mirrored positions, with every word in its zone; name, rules and ID at the same positions on a weapon and a spell; each zone within 0.1 mm of its position (SC-003), shown by its text starting 5 mm across and at the height worked out from the zone's numbers and the type size; the same backs with `fill` off and on (FR-008); text containing `<b>` and `&` printed as written; a line break kept; bold headings, with a gap of about 1.5 mm between parts; a two-line name; a spell with 600 characters of rules, one line of scaling, and verbal and somatic components fits (SC-006); no "Back not ready yet" anywhere
- [ ] T005 [P] [US1] Change the 1, 9, 10 and 18 card test in `tests/pdf-cards.test.ts` to expect rules backs instead of placeholders. For both papers and both flips, use `checkBack` to show that every back is behind its own front and the right way up (SC-007). Remove the checks for "Back not ready yet", for two texts per back and for a centred name
- [ ] T006 [P] [US1] Change `tests/cli.test.ts`: a successful deck run ends with the sentence about the calibration deck in the command contract, and nothing says "placeholder" or "aren't ready". The `--paper letter --flip short --back-dx 1 --backs-order reverse` test finds the back's name by its zone, because it is no longer centred

### Implementation for User Story 1

- [ ] T007 [P] [US1] Implement `src/back.ts`: turn a `Card` into the rules back fields in `data-model.md` (`name`, `parts` with an optional heading, `id`), using the wording in the back contract. No HTML. A back must not depend on the deck's `fill` or `character` (FR-008). Makes T003 pass
- [ ] T008 [P] [US1] Replace the `.back` rule in `src/templates/card.css` with the three back zones, at 10 units per millimetre: name in the existing 10 pt Cinzel, rules at 7 pt starting from the top, bold headings, 15 units between parts, and the ID at 6 pt. No `overflow: hidden`. Don't change any rule that fronts use
- [ ] T009 [US1] In `src/templates/card.ts`, replace `drawPlaceholderBack` with `drawRulesBack`, using the existing `frame`, `zone` and `cell`. Escape every value from a card file. Name the zones as in the back contract (depends on T007, T008)
- [ ] T010 [US1] Use `drawRulesBack` in `src/render.ts`, and change the closing message in `src/cli.ts`. Makes T004, T005 and T006 pass (depends on T009)
- [ ] T011 [US1] Run the supplied deck, make pictures of its pages with `pdftoppm`, and look at both sides. Fix anything cramped or misaligned in `src/templates/card.css`

**Checkpoint**: the six test cards have real backs. Don't merge yet: back text that doesn't fit isn't caught
until US2, and the constitution doesn't allow such a PDF

---

## Phase 4: User Story 2 - Catch back text that doesn't fit (Priority: P2)

**Goal**: back text that leaves its zone, or needs another font, stops the run with a message that says
where.

**Independent Test**: lengthen the text in one zone of the back at a time, and check that each run fails,
names the card and zone, and saves nothing.

### Tests for User Story 2

- [ ] T012 [P] [US2] Change `tests/fit.test.ts`: front zone names gain "front", such as `front text`. Add tests that text too long in `back rules` and an ID too long for `back footer` each give one error with the card file, zone, size, direction and fields to shorten; that a name too long for both title bars gives an error for each side; that one word wider than `back rules` or `back footer` is an error; that `scaling`, `components.m` and `mastery` are named only if the card has them; that one card's front and another card's back are reported in the same run; that one card with both gives front zones before back zones; that twelve copies give one error for each side; and that one overflow matches a separate calculation, with lines of 7 × 1.15 pt in 64 mm. A character such as `漢` in `rules`, `scaling`, a material or `mastery` is an error, reported once if it is on both sides
- [ ] T013 [P] [US2] Change `tests/cli.test.ts`: the fit error now says `front text`, and a deck with rules that are too long exits 1, prints the `back rules` line in the form in the command contract, and leaves earlier PDFs byte for byte

### Implementation for User Story 2

- [ ] T014 [US2] In `src/templates/card.ts`, add "front" to the front zone names, and give backs the card's file and their side, so that `src/fit.ts` can find and tell apart the two sides of a card
- [ ] T015 [US2] Extend the fit check in `src/fit.ts`: measure each file and side once, instead of each file once; add the back rows of the fields table in the command contract to `fieldsIn`; and keep the order in that contract (depends on T014)
- [ ] T016 [US2] Extend the character check in `src/fit.ts` to the words on backs, with names in Cinzel and the rest in Alegreya Sans. Report each character once per card. Let the caller leave backs out, for picture backs in US3 (depends on T015)
- [ ] T017 [US2] In `src/render.ts`, put fronts and backs on the page together when the checks run, before any PDF is made. Makes T012 and T013 pass (depends on T016)

**Checkpoint**: no PDF can have cut-off, overlapping or substituted text on either side

---

## Phase 5: User Story 3 - Use one picture for every back (Priority: P3)

**Goal**: a deck with `"back": "art"` shows its own picture on every back, and problems with it are
warnings.

**Independent Test**: run one deck with a large picture, a small picture, a broken picture and no picture,
then compare the backs and warnings.

### Tests for User Story 3

- [ ] T018 [P] [US3] Change `tests/schema.test.ts` and `tests/load.test.ts`. `backArt` accepts "a picture's path from the project folder" and isn't required; "a blank path counts as left out", and "any other type of value is an error". With `back: "art"`, a left-out `backArt` and a missing file each give one warning with the deck file, the field `backArt` and which case it is, and the deck still loads. With `back: "rules"`, there is no warning about `backArt`, even if its file is missing
- [ ] T019 [P] [US3] Extend `tests/helpers/read-pdf.ts` to return, for each picture, the part that is visible after clipping, because the back picture is stored whole and hidden outside its box. Existing fields and tests must stay the same
- [ ] T020 [US3] Add picture tests to `tests/pdf-backs.test.ts`. Every back shows the picture in the 57 × 82 mm inside the border, for PNG, JPEG and WebP, with no text on the card. Tall and wide pictures keep their proportions, are centred, and show nothing outside that space. Backs are turned 180° with `--flip short`. A part-filled sheet has blank slots. 674 × 969 px gives no warning, while 673 × 969 and 674 × 968 px are used with one warning giving the size and 674 × 969 px. A text file named `.png` and a cut-off picture give one "can't be read" warning and rules backs. Rules that are too long, or have a character the fonts don't have, are errors with rules backs, including after a fallback, but not with picture backs. A 90-card deck with a 1200 × 1400 px picture takes under 30 seconds (SC-008), and a second run gives the same pages (FR-020) (depends on T019)

### Implementation for User Story 3

- [ ] T021 [P] [US3] Add `backArt` to the deck in `src/schema.ts`, handled like a card's `art`. In `src/load.ts`, look for its file only if `back` is `art`, add the two warnings, and return the path and the deck's file name for later messages. Makes T018 pass. Update the deck table in `specs/002-card-data-loader/contracts/files.md` in the same change (depends on T018)
- [ ] T022 [P] [US3] Add the picture back to `src/templates/card.ts` and `src/templates/card.css`: the shared frame, with a 57 × 82 mm box that hides what is outside it. Put the picture in the page's CSS once, drawn whole at the smallest size that covers the box, and centred. Don't use `cover`, which is slow (`research.md`, decision 3)
- [ ] T023 [US3] In `src/render.ts`, read and measure the back picture with the functions that card art uses, then choose the kind of back before drawing pages and checking text. Add the "can't be read" and "too small" warnings from the command contract. Pass the back picture on from `src/cli.ts`, with warnings about the deck before those about cards. Add a test to `tests/cli.test.ts` that a deck with `back: "art"` works from the command line. Makes T020 pass (depends on T021, T022)

**Checkpoint**: all three stories work

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T024 [P] Update `README.md` (FR-021): what is on a back, how to use `backArt`, and what to do when back text doesn't fit. Change the example message to `front text`, and remove every statement that backs are placeholders or unfinished. Keep the advice to line up the calibration deck first. Add notes in `specs/003-card-front-template/contracts/card-front.md` and `specs/003-card-front-template/contracts/cli.md` that point to this feature's contracts for the parts that changed
- [ ] T025 Compare the calibration PDFs and the test deck's fronts with the copies from T001, as pictures made with `pdftoppm`. They must be identical (FR-020). Look at the final backs in colour and in greyscale, and check each against its file in `cards/`
- [ ] T026 Run every check in `specs/004-card-back-template/quickstart.md` except section 6. Undo the trial edits to `cards/`, `decks/` and `assets/`
- [ ] T027 Run `npm run typecheck` and `npm test`, then review the change against each principle in `.specify/memory/constitution.md`. Report the physical print test as not done
- [ ] T028 **Project owner**: show a spell's back from `out/test-cards.pdf` to someone new to the game and check SC-002: they can say what changes at higher levels within 15 seconds. An AI agent must leave this task unchecked
- [ ] T029 **Project owner**: look at a greyscale print or copy of the backs in `out/test-cards-backs.pdf` and check SC-004: nothing is lost without colour. An AI agent must leave this task unchecked

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup (T001) → Foundational (T002) → US1 (T003-T011) → US2 (T012-T017) → US3 (T018-T023) → Polish (T024-T029)
```

- **US1** depends only on the foundational phase.
- **US2** checks the backs that US1 draws, so it follows US1.
- **US3** falls back to US1's backs and uses US2's checks, so it comes last.
- **T028 and T029** can happen any time after T011 and don't block step 5.

### Within Each User Story

- Write tests first and see them fail, then implement.
- Tasks that change the same file run in ID order.
- Type checks and all tests pass before the next story starts.

### Parallel Opportunities

- **US1**: T003 to T006 together, then T007 and T008 together.
- **US2**: T012 and T013 together.
- **US3**: T018 and T019 together, then T021 and T022 together.
- **Polish**: T024 can run beside T025. T026 changes files that T025 reads, so it waits.

---

## Parallel Example: User Story 1

```bash
# Separate files with no dependency on each other:
Task: "Back wording in src/back.ts"
Task: "Back zones and type sizes in src/templates/card.css"
```

---

## Implementation Strategy

### MVP First

1. Finish Setup, Foundational and User Story 1.
2. Stop and look at the six backs. This is the best time to change the layout.
3. Finish User Story 2 before merging, so that no PDF can have text that doesn't fit.

### Incremental Delivery

1. **US1**: six backs with full rules.
2. **US2**: back text that doesn't fit is caught.
3. **US3**: picture backs. Until this is done, a deck with `"back": "art"` prints rules backs without a
   warning, so merge it together with the other two.
4. **Polish**: README, and a check that fronts and calibration haven't changed.

---

## Notes

- Don't fill in circles, change fronts, or add icons, parchment or title bar colours in this feature.
- Step 1's physical print test (T034 in `specs/001-print-layout-calibration/tasks.md`) is still not done.
  Page geometry doesn't change here, so there is no new print test, but no real cards are printed for use
  until that one passes.
- Commit after each task or small group.
