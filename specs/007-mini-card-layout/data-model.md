# Data Model: Mini Cards, Twelve per Sheet

No card or deck file changes. The new data is one print setting and one layout table.

## Card size (print setting)

| Field | Values | Default | Source |
| --- | --- | --- | --- |
| `size` | `standard`, `mini` | `standard` | `--size` |

Added to `PageSettings` beside `paper`, `flip`, `backDx` and `backDy`, so it reaches every page drawn
and the fit check.

## Layout table (`src/impose.ts`)

| Size | Columns | Rows | Per sheet | Scale | Card (mm) | Grid (mm) |
| --- | --- | --- | --- | --- | --- | --- |
| `standard` | 3 | 3 | 9 | 1 | 63 × 88 | 189 × 264 |
| `mini` | 3 | 4 | 12 | 0.75 | 47.25 × 66 | 141.75 × 264 |

Derived values:

- card = standard card × scale
- grid = columns × card width by rows × card height
- margins = (page − grid) / 2 on each axis
- sheets = `ceil(cards / per sheet)`

### Margins

| Size | A4 side | A4 top and bottom | Letter side | Letter top and bottom |
| --- | --- | --- | --- | --- |
| `standard` | 10.5 | 16.5 | 13.45 | 7.7 |
| `mini` | 34.125 | 16.5 | 37.075 | 7.7 |

### Positions

Slots count from 0; `row = floor(slot / columns)`, `col = slot % columns`.

| | Row | Column | Rotation |
| --- | --- | --- | --- |
| Front | `row` | `col` | 0 |
| Back, long-edge flip | `row` | `columns - 1 - col` | 0 |
| Back, short-edge flip | `rows - 1 - row` | `col` | 180° |

x = side margin + col × card width; y = top margin + row × card height.

## Scaled card parts (mini)

| Part | Standard | Mini |
| --- | --- | --- |
| Border | 3 mm | 2.25 mm |
| Text inset | 5 mm | 3.75 mm |
| Card name | 10 pt | 7.5 pt |
| Dice | 11 pt | 8.25 pt |
| Body text, at least | 7 pt | 5.25 pt |
| Labels, at least | 6 pt | 4.5 pt |
| Calibration drift line | 3 mm in | 2.25 mm in |

## Calibration deck

| Size | Boxes | Sheets | Hairline centre |
| --- | --- | --- | --- |
| `standard` | 1–18 | 2 | Box at row 1, column 1 (page centre); offsets 28 mm down, 20 mm left |
| `mini` | 1–24 | 2 | Box at row 1, column 1; offsets 21 mm down, 15 mm left |

Scale ticks stay at 0.5 mm steps up to ±6 mm in both sizes.
