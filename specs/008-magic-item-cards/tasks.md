---

description: "Task list for magic item cards"
---

# Tasks: Magic Item Cards

**Input**: Design documents from `/specs/008-magic-item-cards/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/files.md, contracts/card.md,
contracts/messages.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for validation, formula
results and the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "File contract", "card contract" and "message contract" are `contracts/files.md`, `contracts/card.md` and
  `contracts/messages.md`, and "research N" is section N of `research.md`, all in
  `specs/008-magic-item-cards/`.
- Card values come from the table in research 9. Rules are SRD 5.2.1 text, or an original summary where the SRD
  text doesn't fit. Test cards have no `art`.
- Existing expectations for weapon and spell cards MUST NOT change (FR-025), except the messages and colour table named in
  T004, T005 and T006.

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass (`package.json` doesn't change). Outside the repository, save copies of the PDFs from `npm run cards -- --deck <deck>` for `decks/test-cards.json`, `decks/starter-wizard.json`, `decks/weapons.json` and `decks/spells-level-1.json`, to compare with in T035

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the new type, its folder, colour and icons, so that a magic item can be loaded and drawn at all.
Adding a third type to `Card` breaks type checks in several files at once, so they change together here.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T002 [P] Draw two original icons, `assets/icons/magic-item.svg` and `assets/icons/attunement.svg`, following `specs/006-high-fantasy-style/contracts/icons.md`: view box `0 0 24 24`, only shapes, every fill and stroke `currentColor` or `none`. `magic-item` must differ from `weapon` and the eight school icons, and `attunement` from `concentration` and `ritual`, at 2.6 mm in black and white. Don't copy an existing icon set or game
- [X] T003 In `src/schema.ts`, add `"magic-item"` to `TYPES` and a third strict object to the `card` union, with the shared fields except `typeLine`. Fields from `data-model.md`: `category`, required, one of `armor`, `potion`, `ring`, `rod`, `scroll`, `staff`, `wand`, `weapon`, `wondrous item`; `rarity`, required, one of `common`, `uncommon`, `rare`, `very rare`, `legendary`, `artifact`; `attunement`, required, `true`, `false` or text that isn't blank; `actionType`, required, `action`, `bonus`, `reaction` or `null`; `activationTime`, `range` and `duration`, optional text; `charges`, optional, a strict object of `max` ("whole number, 1 or more") and `regain` ("text or `null`"), both required; `singleUse`, optional `true` or `false`; `baseWeapon`, an optional ID; `ammunition`, optional `true` or `false`. Move `typeLine` out of `everyCard` into the weapon and spell objects. Export `MagicItem` as the inferred type plus `base?: Weapon`, and `Card` as `Weapon | Spell | MagicItem`. A `base` written in a file must still be refused as an unknown field
- [X] T004 In `src/schema.ts`, add the rules between fields, using the existing `always` and `complete` helpers so one mistake doesn't hide another, with the exact messages in the message contract: `activationTime` "only when `actionType` is `null`"; `singleUse: true` with `charges`; `baseWeapon` "Required when `category` is `weapon`, unless `ammunition` is `true`; otherwise not allowed"; `ammunition` "`true` only when `category` is `weapon`, and not with `baseWeapon`"; `range` "not allowed with `baseWeapon`"; and, on magic items only, dice that already hold a bonus in a roll whose formula is only whole numbers. Add tests to `tests/schema.test.ts` for each accepted value list, each missing required field, each rule, a `typeLine` or `base` field being refused, `max: 0` and `regain: null`. Also test that `2d4 + 2` is accepted with no formula on damage, and with a named term. Change the existing unknown-type expectation there from "weapon or spell" to "one of weapon, spell, magic-item"
- [X] T005 In `src/icons.ts`, add `"magic-item"` to the card types and `"attunement"` to the badges in `ICON_NAMES` (needs T002's files). In `src/templates/frame.ts`, add `"magic-item": "#1F2A44"` to `BAR_COLOURS` and return it from `barKey`. In `tests/frame.test.ts`, add the key to the expected colour table; the contrast tests there and in `tests/texture.test.ts` then cover it (SC-007)
- [X] T006 In `src/load.ts`, add `"magic-item": "cards/magic-items"` to `FOLDERS` and to `files`, and change the two messages about places to the message contract's wording for three folders: "Looked for A, B and C." and "has two files, A and B" or "has three files, A, B and C", listing only the files that exist. Update `tests/load.test.ts` for both, with a case for an ID in all three folders
- [X] T007 In `src/front.ts`, make `artLabel` return "Magic item" for `magic-item`, and make `action`, `footer` and `describeFront` handle the type as the card contract says: title bar "Action", "Bonus action" or "Reaction" with `actionIcon`, else `activationTime` as written, else "Always on" (`actionType` is `null` and there is no `activationTime`); `typeLine` built as the capitalised category, a comma, and the rarity; badge "Attunement" unless `attunement` is `false`; `look` with bar and type icon `magic-item`. The footer joins range, duration and uses, leaving out missing parts: `max` of 1 prints "1 charge", others "7 charges", and `singleUse: true` prints "One use". Only the first word starts with a capital, and with no parts it is an empty string
- [X] T008 [P] In `src/back.ts`, add the magic item's parts in the card contract's order: `rules`; heading "Needs attunement" with "By a spellcaster." from the text, or "Any character can attune to it." for `true`; heading "7 charges" (or "1 charge") with `regain`, or "They don't come back." for `null`
- [X] T009 [P] In `src/fit.ts`, make `fieldsIn` name the magic item fields in the message contract's table "Fields named when text doesn't fit"
- [X] T010 In `tests/helpers/print-cards.ts`, add a `magicItem(changes)` builder like `weapon` and `spell`, starting from a small valid item written in the helper, checked with `checkCard`

**Checkpoint**: type checks and all tests pass. A deck naming a hand-written magic item prints. No supplied
card exists yet.

---

## Phase 3: User Story 1 - Print a magic item card (Priority: P1) 🎯 MVP

**Goal**: potions, wands, cloaks and bags print with rarity, attunement, charges and numbers set by the item.

**Independent Test**: `npm run cards -- --deck decks/magic-items.json` with the four cards of this story, and
compare each front and back with the card contract.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [X] T011 [P] [US1] In `tests/front.test.ts`, test fixed numbers from the table in `data-model.md` on a magic item: `save` `[15]` gives dice "DC 15", `attack` `[7]` "d20 + 7", `heal` `2d4` with `[2]` "2d4 + 2", `damage` `1d6` with `[-1]` "1d6 − 1" (U+2212), a total of 0 "+ 0"; each has `circle: false`, no `number` and the label "set by the item", with and without a character. A formula with any named term keeps its circle. A weapon with a formula of only whole numbers keeps its circle (FR-025). Also test each title bar case, the badge, the type line "Wondrous item, very rare", and the footers "150 ft, 7 charges", "One use", "1 charge" and empty
- [X] T012 [P] [US1] In `tests/back.test.ts`, test the parts, their order and their wording for `attunement` of `true`, `false` and text, for `regain` of text and `null`, and for an item with neither
- [X] T013 [P] [US1] Create `tests/magic-items.test.ts`: `decks/magic-items.json` loads with no errors, is blank and in order, each card gives the missing-art warning ending in `the type icon and "Magic item" instead.`, and Potion of Healing, Wand of Fireballs, Cloak of Protection and Bag of Holding have the values in research 9
- [X] T014 [P] [US1] Create `tests/pdf-magic-items.test.ts`, reading real PDFs with `checkFront` and `checkBack` from `tests/helpers/check-card.ts`: the words on each of the four fronts and backs, no circle on any of them, title bar fill `#1f2a44` on both sides, and the attunement badge on the wand and cloak only. Mix a weapon, a spell and a magic item in one deck and check their order (acceptance 6). Extend `checkFront` only if an empty footer needs it, without weakening it for other cards

### Implementation for User Story 1

- [X] T015 [US1] In `src/front.ts`, add the fixed-number rule from `data-model.md` to `describeRoll`, for magic items only: when every term of a formula is a whole number, put the total in `dice`, set `circle: false` and use the label "set by the item". Make `fillRoll` return such a roll unchanged
- [X] T016 [P] [US1] Write `cards/magic-items/potion-of-healing.json`: potion, common, no attunement, bonus action, `heal` `2d4` with `[2]`, `singleUse: true`
- [X] T017 [P] [US1] Write `cards/magic-items/wand-of-fireballs.json`, starting from the example in the file contract: wand, rare, `"a spellcaster"`, action, DEX save `[15]` for half, 8d6 fire, range 150 ft, 7 charges. The rules say up to 3 charges at a time, +1 spell level for each extra charge, and what happens after the last charge
- [X] T018 [P] [US1] Write `cards/magic-items/cloak-of-protection.json`: wondrous item, uncommon, `attunement: true`, `actionType: null`, no rolls, +1 to AC and saving throws while worn
- [X] T019 [P] [US1] Write `cards/magic-items/bag-of-holding.json`: wondrous item, uncommon, `attunement: false`, action, no rolls. The SRD text is 1,114 characters; if `back rules` overflows, write an original summary that keeps the 500 lb and 64 cubic feet limits, the 5 lb weight, the action to take an item out, what happens if it is torn or turned inside out, the 10 minutes of air, and the danger of putting it inside another such item
- [X] T020 [US1] Create `decks/magic-items.json`: name "Magic items", edition "2024", `fill: false`, `back: "rules"`, with the four cards in the order of the spec's FR-027 table. Run it, look at each front and back, and make T011 to T014 pass

**Checkpoint**: story 1 works on its own and can be shown.

---

## Phase 4: User Story 2 - Print a magic weapon (Priority: P2)

**Goal**: +1 Longsword prints with its base weapon's rules and the bonus in its circles' labels.

**Independent Test**: print +1 Longsword beside Longsword, blank and filled, with and without longsword
proficiency.

### Tests for User Story 2

- [X] T021 [P] [US2] In `tests/load.test.ts`, test that a magic weapon gets `base`, whether or not the base weapon is in the deck; that a base weapon outside the deck adds no art warning and no card; that a mistake in the base weapon's card is reported once, against its own file, even if two magic weapons share it and it is in the deck; that a base weapon of another edition is an error against its own file; that `"longswrd"` gives the message contract's error on `baseWeapon`; that an item with `ammunition: true` loads with no `base`; and that a filled deck with no `proficientWeapons` is refused, naming +1 Longsword
- [X] T022 [P] [US2] In `tests/resolve.test.ts`, test `["STR", "PROF", 1]` on a magic weapon with STR 3 and proficiency 2: 6 with `longsword` in `proficientWeapons`, and 4 and not proficient without it. On a magic item with no base weapon, `PROF` always counts and `proficientWeapons` isn't needed
- [X] T023 [P] [US2] In `tests/front.test.ts` and `tests/back.test.ts`, test a magic weapon with a `base`: labels "STR + PROF + 1" and "STR + 1", "STR + 1, not proficient" when filled, properties and two-handed lines and footer "Melee, 5 ft" worded as on the base weapon, "Melee, 5 ft, 3 charges" with charges, and the mastery part last on the back. A `baseWeapon` with no `base` throws

### Implementation for User Story 2

- [X] T024 [US2] In `src/resolve.ts`, add and export one helper that gives the weapon ID deciding `PROF`, from the "Proficiency" table in `data-model.md`: a weapon's own ID, a magic item's `baseWeapon`, or none. Use it in `resolveFormula`, and in `missingFields` in `src/load.ts`
- [X] T025 [US2] In `src/load.ts`, split reading and checking a card from finding its art, and keep each file's result so it is read and reported once. For a magic item with a `baseWeapon`, check that the weapon's file exists, load it with the same checks, and attach it as `base`. Look for art only for cards in the deck
- [X] T026 [US2] In `src/front.ts` and `src/back.ts`, use `base` for the range, properties, two-handed damage and mastery, sharing the weapon card's wording instead of copying it. Throw if there is a `baseWeapon` but no `base`
- [X] T027 [US2] Write `cards/magic-items/longsword-plus-1.json` from the example in the file contract, and add it last in `decks/magic-items.json`. Extend `tests/magic-items.test.ts` with its values, and `tests/pdf-magic-items.test.ts` with its blank front, its back, and circles holding 6 and 4, or 4 and 4 without proficiency

**Checkpoint**: stories 1 and 2 both work.

---

## Phase 5: User Story 3 - Use the character's own spell numbers (Priority: P2)

**Goal**: Staff of Fire has a circle for its holder's spell save DC, and a filled deck prints it.

**Independent Test**: print Staff of Fire and Wand of Fireballs, blank and filled.

- [X] T028 [P] [US3] In `tests/load.test.ts`, test that a filled deck of only Wand of Fireballs and Potion of Healing loads with no `character` (FR-012), and that adding Staff of Fire asks for `proficiency` and `spellAbility` but not `proficientWeapons`
- [X] T029 [US3] Write `cards/magic-items/staff-of-fire.json`: staff, very rare, `"a druid, sorcerer, warlock, or wizard"`, action, one roll (DEX save for half with `[8, "PROF", "SPELL"]`), 10 charges, no range. The front text gives each spell's charge cost and dice: Burning Hands 1 (3d6), Fireball 3 (8d6), Wall of Fire 4 (5d8). The rules cover Resistance to fire, the spells, and what happens after the last charge. Add it third in `decks/magic-items.json`
- [X] T030 [US3] Extend `tests/magic-items.test.ts` with the staff's values and with all six cards in order, and `tests/pdf-magic-items.test.ts` with its front: blank, an empty circle after `DC` labelled "8 + PROF + SPELL"; filled with INT 3 and proficiency 2, 13 in the circle while the wand still prints `DC 15` with no circle

**Checkpoint**: all six test cards print, blank and filled.

---

## Phase 6: User Story 4 - Add your own magic item (Priority: P3)

**Goal**: someone can write a card file with no code change, and a mistake is explained.

**Independent Test**: copy a test card into a new item and print it, then make one mistake at a time.

- [X] T031 [P] [US4] In `tests/cli.test.ts`, with `makeProject`: a new `cards/magic-items/` file named in a deck prints; and rarity "epic", `baseWeapon` "longswrd" and `charges` with `singleUse: true` each exit with code 1, print the message contract's message with file and field, and write no PDF
- [X] T032 [P] [US4] In `tests/fit.test.ts`, test that a magic item's overflow names the fields in the message contract for `front title bar` (with `activationTime`), `front text`, `front footer` and `back rules`, and that the longest type line, "Wondrous item, very rare", and an empty footer cause no problem. Fix `src/fit.ts` if a test fails
- [X] T033 [US4] Update `README.md`: magic item cards and `decks/magic-items.json`; "set by the item" in "Read a card"; the two icons and the midnight blue bar in "Know the icons"; base weapons in "Fill in a deck"; and `cards/magic-items/` in "Add a card", with a link to the file contract
- [X] T034 [P] [US4] In `specs/002-card-data-loader/contracts/files.md`, add the third type and folder, point to the file contract, and move `typeLine` out of the "Every card" table into the weapon and spell tables. In `specs/005-filled-decks/contracts/filled-circles.md`, add rows to "What each term adds" for `PROF` on a magic weapon (counts if its base weapon is in `proficientWeapons`) and on any other magic item (always counts), and say that a formula of only whole numbers on a magic item has no circle. In `specs/006-high-fantasy-style/contracts/icons.md`, add both icon names to its two tables

**Checkpoint**: all four stories work.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T035 Compare new PDFs of the four decks from T001 with the saved copies, page by page as pictures (`pdftoppm -r 100`): no pixel may differ (SC-004). Report any difference instead of accepting it
- [X] T036 [P] In `tests/pdf-magic-items.test.ts`, print all six cards on A4 and Letter in standard and mini size with no errors, checking page size and one sheet each (SC-001, FR-026), and once with a picture back (FR-020)
- [X] T037 [P] Update `docs/product-spec.md` (FR-030): move magic items from "not built yet" to done, and add the card type to the front zones, back, visual style, icons, data model, roll kinds (fixed numbers), folders, errors and test cards. Update its "Last updated" line
- [X] T038 Follow `specs/008-magic-item-cards/quickstart.md` sections 1 to 5. Look at every front and back in colour and greyscale (constitution gate 5), including that no text or badge is crowded, and fix what is wrong
- [X] T039 Run `npm run typecheck` and `npm test` a last time, then report the standard and mini print tests and SC-006 as **not done**. Tell the project owner that the constitution's version 1 scope line in `.specify/memory/constitution.md` is out of date, and don't change it without their approval

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)** comes first.
- **Foundational (T002 to T010)** needs setup and blocks every story.
- **Story 1** needs only the foundation. **Stories 2 and 3** need the foundation and story 1's deck file
  (T020). Story 3's wand comparison also needs T015 and T017.
- **Story 4** is best last: its messages cover base weapons from T025, and its README covers all six cards.
- **Polish** needs every story.

### Within Phases

- T003 before T004, T006, T007, T008 and T009. T002 before T005. T005 before T007 and T008.
- Type checks fail between T003 and T009, because every use of `Card` has to handle the new type. Run them at
  the end of the phase.
- T011 to T014 before T015 to T020. T021 to T023 before T024 to T027. T024 before T025.
- T027 and T029 both change `decks/magic-items.json`, `tests/magic-items.test.ts` and
  `tests/pdf-magic-items.test.ts` (with T030), so do stories 2 and 3 one after the other.

## Parallel Examples

```text
Foundation, after T003 and T005:  T008 (back.ts) and T009 (fit.ts)
Story 1 tests:                    T011, T012, T013 and T014
Story 1 cards, after T015:        T016, T017, T018 and T019
Story 2 tests:                    T021, T022 and T023
Story 4:                          T031, T032 and T034
Polish:                           T036 and T037
```

## Implementation Strategy

- **MVP**: setup, foundation and story 1. Four kinds of magic item print, with fixed numbers and attunement.
- **Then**: story 2 (magic weapons), story 3 (the holder's DC) and story 4 (messages and documents), stopping at
  each checkpoint to run the tests.
- Commit after each phase, and don't print any card for use until the paper tests pass.
