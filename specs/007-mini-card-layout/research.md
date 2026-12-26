# Research: Mini Cards, Sixteen per Sheet

## 1. How to make a mini card

- **Decision**: draw the standard card unchanged and scale its SVG group by 0.75 on the page.
- **Rationale**: every card part is already drawn inside one group in 63 × 88 mm coordinates
  (`src/pages.ts`, `src/templates/card.ts`). One transform shrinks border, frame, art, circles, icons and
  the HTML text together, so the mini card is the standard card at 75% by construction, as FR-004 and
  the constitution require. The templates, CSS and frame art need no second copy.
- **Alternatives considered**: a second CSS file with every size multiplied by 0.75 (two layouts to keep
  in step, easy to get one number wrong); setting the PDF print scale (scales the whole page, including
  margins, labels and cut marks, so the page would no longer be A4 or Letter).

## 2. Why 75% and 4 × 4

- **Decision**: 47.25 × 66 mm cards, 4 columns and 4 rows, 189 × 264 mm grid.
- **Rationale**: 264 mm is the same grid height as standard cards, so the Letter top and bottom margin
  stays 7.7 mm, which already holds the sheet label and cut marks. A larger scale would not leave that
  margin on Letter. Four columns of 47.25 mm are 189 mm, the standard grid width, so the side margins
  are also the standard ones (10.5 mm on A4, 13.45 mm on Letter). The first build used 3 columns; the
  user asked for 4 once they saw it.
- **Alternatives considered**: 45 × 68 mm "mini euro" size (not an even scale, so text and zones would
  need redesigning); 3 × 4, twelve per sheet (wastes a column's width of paper).

## 3. Where the size lives

- **Decision**: a print setting, `--size standard|mini`, carried in `PageSettings` beside paper and flip.
- **Rationale**: like paper and flip, it changes how a deck prints, not what its cards say
  (Principle IV). The same deck can print both ways. No schema change, so gate 6 doesn't apply.
- **Alternatives considered**: a deck field (ties a print choice to the deck, and needs a schema and data
  change).

## 4. Mirroring with four rows

- **Decision**: long-edge backs: same row, column `columns - 1 - col`, upright. Short-edge backs: row
  `rows - 1 - row`, same column, rotated 180°. Both read `columns` and `rows` from the layout table.
- **Rationale**: these are today's rules with the row count no longer fixed at 3. `throughPaper` already
  works from the page size alone, so tests can keep checking each back's centre against the point behind
  its front.

## 5. Calibration deck marks on a mini sheet

- **Decision**: centre the hairlines and scales on the box in row 1, column 1, and multiply their offsets
  from that centre (28 mm down, 20 mm left) by the card scale. Scale ticks stay real millimetres.
- **Rationale**: on a standard sheet that box's centre is the page centre, so standard output is
  unchanged. On a mini A4 sheet the page centre is on the line between rows 1 and 2, so marks must move
  into a box; with 4 columns it is also on a column line. Scaled offsets (21 mm and 15 mm) keep the
  ±6 mm scales and their labels inside a 47.25 × 66 mm box. The "Top of page" arrow moves for the same
  reason, to the middle of the top box in column 1, and shrinks with the card so it stays clear of the
  upside-down "back" word on short-edge backs.
- **Alternatives considered**: leaving marks at the page centre (they would sit across a cut line).

## 6. Overflow in mini millimetres

- **Decision**: pass the printed card width to the in-browser measure.
- **Rationale**: it already divides by the card's on-screen width over its width in millimetres, so
  giving it 47.25 for mini reports what someone would measure on the mini card (spec edge case). Because
  the scale is even, the same cards overflow in both sizes.

## 7. Art resolution warnings

- **Decision**: keep the current pixel thresholds.
- **Rationale**: a picture that is 300 dpi on a standard card is 400 dpi on a mini card. Lowering the
  thresholds for mini would let blurrier art pass for standard printing of the same deck.
