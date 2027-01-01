---

description: "Task list for the ability banner"
---

# Tasks: Ability Banner

**Input**: Design documents from `/specs/011-ability-banner/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/files.md, contracts/banner.md,
contracts/messages.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for validation and the generated
PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "File contract", "banner contract" and "message contract" are `contracts/files.md`, `contracts/banner.md` and
  `contracts/messages.md`, "research N" is section N of `research.md`, and "table A", "B" and "C" are in `spec.md`, all in
  `specs/011-ability-banner/`.
- No card's `rules`, `rolls`, `uses`, `tip` or `art` changes (data-model.md). Edit only the named fields, and keep each
  file's formatting.
- "Run the tests" means the parts in `quickstart.md` section 1, run side by side.

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then the type check and the tests (325 tests on 2027-01-01; `package.json` doesn't change). Outside the repository, save copies of the three PDFs that `npm run cards -- --deck <deck>` makes for every file in `decks/`, and for a temporary deck that lists every card in `cards/` once, to compare with in T030

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the two fields and their rules, the data the rules demand, and the icons. The rules and the data land
together, because 36 supplied cards fail the rules without it. Cards still print as before at the end.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T002 [P] Draw two original icons, `assets/icons/trigger.svg` (a lightning bolt) and `assets/icons/passive.svg` (a check mark), by the rules in `specs/006-high-fantasy-style/contracts/icons.md`: view box `0 0 24 24`, only shapes, every fill and stroke `currentColor` or `none`. Compare them with every other icon at 2.6 mm in greyscale, and redraw one that looks like another (FR-006). Don't copy an icon set or game
- [X] T003 In `src/icons.ts`, add `"trigger"` and `"passive"` to the action group of `ICON_NAMES` (needs T002). `tests/icons.test.ts` compares the list with the folder and checks that no two icons are the same, so it should pass unchanged
- [X] T004 In `tests/schema.test.ts`, write failing tests for every row of the message contract's "New errors", on a magic item, a feat and a class feature where it applies, with the exact message and only one problem each. Test that these are accepted: triggered with a condition; passive without one; passive with "while you wear no armor"; an action, a bonus action and a longer time each with and without a condition; and a condition on a weapon and on a spell. Test that a reaction without a condition is refused on all five types, and that a wrong `actionType` gives no `abilityKind` or `condition` problem
- [X] T005 In `src/schema.ts`, add `condition: text.optional()` to `everyCard`, and `abilityKind` to the shared `activation` fields. Rules from `data-model.md`: `abilityKind` is "Required when `actionType` is `null` and there is no `activationTime`. Refused otherwise"; `condition` is "Required when the card is triggered. Optional otherwise. Must start with "while " when the card is passive". Write each rule once and share it between types, in the style of `timeFits` and `TIME_FITS` (`when: () => true`, `complete`), so that T004's messages come out word for word. A missing or wrong `abilityKind` must give no `condition` problem
- [X] T006 [P] In `cards/class-features/`, `cards/feats/` and `cards/magic-items/`, add `abilityKind` to the 30 cards in table A, straight after `actionType`, and `condition` after it on the 11 triggered ones
- [X] T007 [P] In `cards/class-features/deflect-missiles.json`, `cards/class-features/uncanny-dodge.json` and `cards/spells/counterspell.json`, `feather-fall.json`, `hellish-rebuke.json` and `shield.json`, add the `condition` in table B after `actionType`
- [X] T008 Update the inline cards that the new rules refuse: the feat in `tests/helpers/print-cards.ts`, the feat and other `actionType: null` cards in `tests/schema.test.ts`, and any test in `tests/` that checks a reaction or an `actionType: null` card with the schema. Give each the smallest valid `abilityKind` and `condition`. Don't weaken an expectation
- [X] T009 Create `tests/ability-banner.test.ts`. Write out tables A and B by card ID, and check every file in `cards/` with `checkCard`: the 30 cards have exactly the `abilityKind` in table A, no other card has one, and the 11 triggered cards and 6 reactions have exactly the `condition` in their row (FR-017)

**Checkpoint**: type checks and all tests pass. Every deck still prints, and looks as it did before.

---

## Phase 3: User Story 1 - Tell the three kinds apart (Priority: P1) 🎯 MVP

**Goal**: every front has a banner whose fill, icon and words show the kind, and the type line no longer holds the action.

**Independent Test**: `npm run cards -- --deck decks/class-features.json`, and compare Rage, Sneak Attack, Uncanny Dodge and
Improved Critical with the banner contract, in colour and greyscale.

### Tests for User Story 1

> Write these first. They fail until T014 to T017.

- [X] T010 [P] [US1] In `tests/front.test.ts`, replace the expectations for `action` and `look.actionIcon` with `banner` and `look.kind` and `look.bannerIcon` from `data-model.md`. Cover each row of the banner contract's words table, including a spell with a long `castingTime` and "always on" for a passive card without a condition. Test that `uses` doesn't change the banner, and that a character doesn't either (FR-015)
- [X] T011 [P] [US1] In `tests/helpers/check-card.ts`, set the art zone to 11–33, add "ability banner" at 33–38, expect only `typeLine` on the type line, and replace `action` in `ExpectedFront` with `banner`, the words then the condition. Drop the check that the action ends at the right margin. Update the expected fronts in `tests/helpers/test-fronts.ts`, `tests/pdf-cards.test.ts`, `tests/pdf-filled.test.ts`, `tests/pdf-magic-items.test.ts`, `tests/pdf-feats.test.ts` and `tests/pdf-class-features.test.ts`
- [X] T012 [P] [US1] Create `tests/pdf-ability-banner.test.ts`. Print one sheet with an action, a bonus action, a reaction, a triggered card, a passive card with a condition, one without, and a spell that takes 1 minute. Check in the PDF, by the banner contract: the zone at 33–38 mm down and 5–58 mm across; each kind's fills, edge and text colours; the icon 2.6 mm at most and 0.8 mm before the words, and none for the long casting time; words bold and condition regular, both 7 pt on one line; and no "No action" anywhere, with "always on" only on the passive card without a condition (FR-003). Print the same sheet in mini size, and check that it is 75% of this
- [X] T013 [P] [US1] In `tests/art.test.ts`, change the smallest size to 626 × 260 px, with 625 × 260 and 626 × 259 giving the warning, and the picture's place to 53 × 22 mm. In `tests/pdf-style.test.ts`, change the ivory zone to 53 × 22 mm and the type icon's band to 11–33 mm, look for the action icon in white in the banner, and skip the action's words in the step 5 positions with a comment that says why. Don't edit `tests/fixtures/step5-positions.json`

### Implementation for User Story 1

- [X] T014 [US1] In `src/front.ts`, replace `action` in `Front` with `banner: { words, condition? }`, and `look.actionIcon` with `look.kind` and `look.bannerIcon`, worked out as the "Ability kind" and "Front" tables in `data-model.md` say. Remove the `uses` test behind "No action". Update the comments that mention "Always on" and "No action"
- [X] T015 [US1] In `src/templates/card.ts`, draw the banner between the art and the type line: a zone titled `front ability banner` with the kind as a class, holding a cell with the icon and words, then a cell with the condition if there is one. Draw only the type line's left cell on the type line. Nothing else in the HTML changes
- [X] T016 [US1] In `src/templates/card.css`, set `.art` to 220 units high and add the banner at 330, 50 high, with the padding, colours and edges in the banner contract. The first cell can't shrink. The second takes the rest and doesn't wrap. Take an edge's width off the padding, so text starts in the same place on every kind. Remove the `.action` rule
- [X] T017 [P] [US1] In `src/templates/frame.ts`, set `ART.height` to 22. In `src/render.ts`, set `SMALLEST_ART` to 626 × 260. In `scripts/fetch-srd.ts`, correct the comment that gives the old size. Don't run that script or change a picture (FR-009)
- [X] T018 [US1] Run the tests until T010 to T013 pass. Print `decks/class-features.json`, and look at the fronts in colour and greyscale with the words covered (SC-003, constitution gate 5)

**Checkpoint**: story 1 works on its own and can be shown. Every card has a banner.

---

## Phase 4: User Story 2 - See when an ability applies (Priority: P2)

**Goal**: all 46 cards give their condition in the banner, and no summary repeats it.

**Independent Test**: print every card in tables A, B and C, and compare each banner with its row.

- [X] T019 [US2] In `tests/ability-banner.test.ts`, add the 6 passive conditions in table A and the 10 in table C, and check that exactly 33 cards have a `condition`. Write out the 32 summaries in research 8 and check them by card ID. Update the patterns in `tests/feats.test.ts`, `tests/class-features.test.ts` and `tests/magic-items.test.ts` only where a new summary no longer matches
- [X] T020 [P] [US2] In `cards/class-features/`, `cards/feats/` and `cards/magic-items/`, add the 6 passive conditions in table A, and the conditions in table C that belong to these folders
- [X] T021 [P] [US2] In `cards/spells/`, add the conditions in table C to `divine-smite.json`, `ensnaring-strike.json`, `hail-of-thorns.json`, `searing-smite.json` and `shining-smite.json`
- [X] T022 [US2] Replace the `summary` of the 32 cards in research 8, word for word (FR-018; needs T020 and T021). Then correct the expected text in the PDF tests that print any of them
- [X] T023 [US2] Extend `tests/pdf-ability-banner.test.ts`: all 46 cards print with no errors, and each banner says what its row in the tables says. Print each card once, on as few sheets as possible, so that the test stays quick

**Checkpoint**: every supplied card says when it applies.

---

## Phase 5: User Story 3 - Add a card with the right banner (Priority: P3)

**Goal**: a mistake in a card file is explained, and the guides say how to choose a kind.

**Independent Test**: copy a supplied card, change its kind and condition and print it, then make one mistake at a time.

- [X] T024 [P] [US3] In `tests/fit.test.ts`, test that a condition of 60 letters is reported in `front ability banner` as too wide, naming `condition`; that a long `activationTime` and a long `castingTime` are reported there by name; that the type line no longer names either; and that the longest supplied banner, Counterspell's, fits. Change the tests that expect the action's words or icon on the type line. Then, in `src/fit.ts`, make `fieldsIn` follow the message contract's table "Text that doesn't fit"
- [X] T025 [P] [US3] In `tests/cli.test.ts`, with `makeProject`: a new triggered class feature prints; and a class feature without `abilityKind`, a reaction without `condition`, a bonus action with `abilityKind` and a passive card whose condition starts with "if" each exit with code 1, print the message contract's message with file and field, and write no PDF
- [X] T026 [P] [US3] Update `README.md` (FR-019): the three kinds and how to read the banner in "Read a card", in place of what it says about "Always on" and "No action"; the two new icons, and "Ability banner" as the place of the action icons, in "Know the icons"; `abilityKind` and `condition` in "Add a card", with the rule for choosing between triggered and passive, a link to the file contract, and a note that reactions and no-action cards written earlier need the new fields; and 626 × 260 px and 53 × 22 mm in "Add art"
- [X] T027 [P] [US3] Point the older contracts to this feature's: in `specs/002-card-data-loader/contracts/files.md`, `specs/008-magic-item-cards/contracts/files.md`, `specs/009-feat-cards/contracts/files.md` and `specs/010-class-feature-cards/contracts/files.md`, add the two fields, and replace what they say about "Always on" and "No action"; do the same for the art zone, type line and art size in `specs/003-card-front-template/contracts/card-front.md` and `cli.md`, and in `contracts/card.md` and `contracts/messages.md` of 008, 009 and 010; and add `trigger` and `passive` to both tables in `specs/006-high-fantasy-style/contracts/icons.md`, where the action icons now show in the ability banner

**Checkpoint**: all three stories work.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T028 [P] Update `docs/product-spec.md` (FR-019): remove "Planned next" and list the banner under "Added after version 1"; change the card drawings, front zones, art size, shared fields, per-type fields, visual style and errors; replace "Always on" and "No action" in the type line row and the test card tables; and correct the weapon and spell examples if a field changed. Update its "Last updated" line
- [X] T029 Follow `specs/011-ability-banner/quickstart.md` sections 2 to 4. Print every deck in `decks/`, and the deck of all 350 cards from T001, on A4 and Letter in both sizes, with no errors (SC-001). Look at the party's five decks for cropped art and cramped banners, and fix what is wrong
- [X] T030 Compare the new PDFs with the copies from T001 as pictures (`pdftoppm -r 100`). Every back must be the same. On fronts, nothing below 44.5 mm may differ on cards outside tables A, B and C (SC-005). Report any difference instead of accepting it
- [X] T031 Run the type check and the tests a last time. Report the standard and mini print tests and SC-006 as **not done**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)** comes first, because T030 needs PDFs made before any change.
- **Foundational (T002 to T009)** blocks every story.
- **Story 1** needs only the foundation.
- **Story 2** needs story 1, because it shows conditions in the banner.
- **Story 3** needs story 1. It can go before or beside story 2, except that T024's Counterspell case uses data from T007
  and nothing from story 2.
- **Polish** needs every story.

### Within Phases

- T002 before T003. T004 before T005. T005 to T008 land in one commit, because tests fail between them. T009 comes last.
- T010 to T013 before T014 to T017. T014 before T015, and T015 before T016. T018 comes last.
- T019 before T020 to T022, and T022 before T023.

## Parallel Examples

```text
Foundation:       T002 and T004, then T006 and T007
Story 1 tests:    T010, T011, T012 and T013
Story 1 code:     T017 beside T014 to T016
Story 2 cards:    T020 and T021
Story 3:          T024, T025, T026 and T027
```

## Implementation Strategy

- **MVP**: setup, foundation and story 1. Every card shows its kind, and triggered cards and reactions say when they
  apply. Until story 2, passive cards with a condition still print "always on", so don't print cards for use yet.
- **Then**: story 2 (the other conditions and the summaries) and story 3 (messages and guides), stopping at each
  checkpoint to run the tests.
- Commit after each phase, and don't print any card for use until the paper tests pass.
