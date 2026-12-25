# Data Model: Print Layout and Calibration Deck

**Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

All lengths are millimetres. `x` runs right and `y` runs down from the page's top left corner. Rows,
columns and slots count from 0; sheet and box numbers count from 1. Nothing is stored between runs.

## Paper

| Name | Width | Height | Side margin | Top margin |
| --- | --- | --- | --- | --- |
| `a4` | 210 | 297 | 10.5 | 16.5 |
| `letter` | 215.9 | 279.4 | 13.45 | 7.7 |

Margins are calculated from the page and the 189 × 264 grid, not stored separately.

## Print settings

| Field | Values | Default |
| --- | --- | --- |
| `paper` | `a4`, `letter` | `a4` |
| `flip` | `long`, `short` | `long` |
| `backDx`, `backDy` | -5 to 5 | 0 |
| `backsOrder` | `same`, `reverse` | `same` |
| `out` | path ending in `.pdf` | `out/calibration.pdf` |

## Numbered box

| Field | Rule |
| --- | --- |
| `number` | Whole number from 1, unique in the deck |

It is 63 × 88 and centred on its position. It shows an outline, a line 3 inside the edge, its number,
and the word "front" or "back" under the number. The word shows the side and which way is up.

## Sheet

| Field | Rule |
| --- | --- |
| `number` | From 1, in print order |
| `boxes` | 1 to 9 boxes; the slot is the index in this list |

Sheets are made by splitting the boxes into groups of nine. A deck of `N` boxes has `ceil(N / 9)`
sheets. Zero boxes is an error.

## Position

| Field | Front | Back, long edge | Back, short edge |
| --- | --- | --- | --- |
| `row` | `floor(slot / 3)` | same | `2 - row` |
| `col` | `slot % 3` | `2 - col` | same |
| `rotate` | 0 | 0 | 180 |

The top left corner is `x = side margin + 63 × col` and `y = top margin + 88 × row`. Rotation is
around the box's centre.

**Through-paper point**: the front point `(x, y)` is behind the back point `(width - x, y)` for
long-edge flip and `(x, height - y)` for short-edge flip. Calibration marks use this rule. Tests
also check that it agrees with the table above for every slot.

## Page

| Field | Rule |
| --- | --- |
| `sheet` | Sheet number |
| `side` | `front` or `back` |

- **Label**: "Sheet 2 back", at least 7 pt, in the top margin above the middle column. It is at least
  5 from the paper edge and never crosses the grid.
- **Cut marks**: front only. Each of the 4 vertical and 4 horizontal grid lines has a mark at both
  ends, running 3 outwards from the grid. That makes 16 marks, including on part-filled sheets.
- **Offset**: on a back page, everything moves by `backDx` and `backDy`.

## Calibration marks

These are drawn over the boxes on every calibration page. Points are measured from the page centre.

| Mark | Front page | Back page |
| --- | --- | --- |
| Arrow with "Top of page" | Middle column, top row, clear of the number, pointing to the page's top edge | Same |
| Horizontal drift | Vertical hairline at (0, 28) | Horizontal scale centred on the through-paper point |
| Vertical drift | Horizontal hairline at (-20, 0) | Vertical scale centred on the through-paper point |

Scales run from -6 to 6 with a tick every 0.5 and a longer tick every 1. The horizontal scale
increases to the right and is labelled "Add to --back-dx". The vertical scale increases downwards
and is labelled "Add to --back-dy". They follow the back page and never rotate with a box.

## Output set

| File | Pages |
| --- | --- |
| Fronts | Front of each sheet, in order |
| Backs | Back of each sheet, in order, or last sheet first with `reverse` |
| Combined | Front then back of each sheet, always in order |

**Stages of a run**: options checked → pages laid out → PDFs made in memory → files saved. A failure
at any stage ends the run with no new PDFs and any earlier ones unchanged.
