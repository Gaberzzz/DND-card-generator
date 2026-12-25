# Research: Card Data, Loader and Test Cards

**Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

Findings marked "prototype" come from a throwaway script run on Node.js 22.24 with `zod` 4.6.7. The
script also passed the project's type checker, TypeScript 7.1.2.

## 1. Checking data

- **Decision**: add `zod` 4.6.7 and describe each card type, roll kind and deck with it.
- **Rationale**: one description gives both the check and the TypeScript type, so they can't drift
  apart. It has no dependencies. In the prototype it gave exact places such as `rolls[0].formula[1]`,
  picked the right rules from `type` and `kind`, and rejected unknown fields, including `__proto__`.
- **Alternatives considered**: hand-written checks, which need no dependency but repeat every field in
  a type and a check. JSON Schema with `ajv`, which needs separate types and brings its own
  dependencies.

## 2. Wording of errors

- **Decision**: write our own messages from `zod`'s error details in one function. Turn on
  `reportInput` so a missing field can be told apart from a wrong one.
- **Rationale**: the built-in text, such as "expected string, received undefined", is written for
  programmers. Our wording also stays the same if `zod` changes its text.
- **Alternatives considered**: `z.prettifyError`, which uses the built-in text.

## 3. Reporting every error at once

- **Decision**: make the limit of two rolls and the paired `count` fields custom checks that always
  run. Each must cope with a value of the wrong type.
- **Rationale**: in the prototype, a plain `.max(2)` on the list hid every error inside the rolls.
  Custom checks that always run reported both. One of them crashed when a roll was `null`, so each
  needs a guard and a test for that.
- **Alternatives considered**: accepting hidden errors, which breaks FR-019.

## 4. Formula terms

- **Decision**: one custom check for a term: a whole number or a name from the list.
- **Rationale**: it gives one clear message with the accepted terms. A union of two types gives a
  nested error that is hard to word. It is written with `refine`, not `z.custom`: errors from `z.custom`
  stopped the two-roll limit from running, which the tests caught.

## 5. Finding a card

- **Decision**: list the file names in `cards/weapons/` and `cards/spells/` once, and match
  `<id>.json` exactly.
- **Rationale**: Windows and macOS normally ignore case when opening a file, so `Longsword.json` would
  load there and fail on Linux. Comparing names gives the same result everywhere. It also finds an ID
  in both folders without opening unrelated files.
- **Alternatives considered**: reading every card file, which lets an unfinished card block an
  unrelated deck.

## 6. Reading JSON

- **Decision**: use `JSON.parse`, after removing a byte order mark if there is one. Include its message
  in the error.
- **Rationale**: some Windows editors add that invisible mark, and `JSON.parse` rejects it (prototype).
  On Node.js 22 the message usually gives a line and column.
- **Limit**: if a field appears twice in one object, `JSON.parse` keeps the last one without saying
  so. Catching that needs another parser, which isn't worth a dependency here.

## 7. `--deck` and the other options

- **Decision**: require exactly one of `--deck` and `--calibrate`. Check every print option in both
  cases. `--out` has no default with `--deck` until step 3 uses it.
- **Rationale**: a wrong option is reported now instead of when step 3 arrives.

## 8. Test card values

- **Decision**: use the product spec's table and short original summaries of the rules.
- **Rationale**: each value in that table was compared with the
  [official SRD 5.2.1 PDF](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf),
  and all of them match. The PDF adds two details that belong in the rules text: Burning Hands and
  Fire Bolt set light to flammable objects that nobody is wearing or carrying.

## 9. SRD credit

- **Decision**: put the SRD's own attribution statement in the README, word for word, with no other
  credit to its publisher.
- **Rationale**: the PDF's legal page requires that statement and asks for no other attribution. It
  reads:

  > This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of
  > the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
  > Creative Commons Attribution 4.0 International License, available at
  > https://creativecommons.org/licenses/by/4.0/legalcode.
