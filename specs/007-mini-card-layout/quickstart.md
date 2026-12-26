# Quickstart: Checking Mini Cards

## Setup

```bash
npm ci
```

## Automated checks

```bash
npm run typecheck
```

```bash
npm test
```

Both must pass. Existing layout, calibration, text-position and style tests must pass without changes,
which shows standard output is unchanged (SC-004).

## Mini calibration deck

```bash
npm run cards -- --calibrate --size mini
```

Expect `out/calibration-fronts.pdf` and `out/calibration-backs.pdf` with 2 pages each, and
`out/calibration.pdf` with 4. Boxes 1–24 are 47.25 × 66 mm in 3 columns and 4 rows; box 1's back is top
right. Repeat with `--flip short` (box 1's back bottom left, turned over) and `--paper letter` (margins
37.075 mm and 7.7 mm). See [data-model.md](./data-model.md) for every number.

## Mini cards

```bash
npm run cards -- --deck decks/test-cards.json --size mini --out out/test-cards-mini.pdf
```

Open the PDFs and compare a card with the standard run of the same deck: the same text, art, circles,
colours and icons in the same places, at 75% size. The message counts sheets of twelve.

## Errors

```bash
npm run cards -- --calibrate --size huge
```

Expect exit code 1, a message naming `--size`, `huge` and `standard or mini`, and no new PDF.

## Paper (not automated)

Print the mini calibration deck in two passes at 100% scale and hold each sheet to the light. All 24
backs should be behind their fronts with drift inside the 2.25 mm border (SC-005). Also check that a
printed mini test card is readable at arm's length (SC-006). Until both are done, report them as
**not done**.
