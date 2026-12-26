# Research: High Fantasy Frame Art, Icons and Colours

**Date**: 2026-12-26 | **Plan**: [plan.md](./plan.md)

Contrast ratios are worked out from the colours with the WCAG 2 formula. Clearances are worked out from
the zone positions in step 3 and step 4 and the type sizes; the PDF tests measure the real values.

## 1. Where the frame is drawn

- **Decision**: in the card's SVG, in millimetres, by a new `src/templates/frame.ts`. An under layer goes
  before the HTML that holds the text, and an over layer after it.
- **Rationale**: each card is already an SVG group with the border and white body as rectangles, and the
  text in a `foreignObject` on top. Drawing the frame the same way keeps every position in millimetres,
  as the constitution asks, and leaves the HTML zones exactly where they are. Lines and leaves become
  vector shapes in the PDF, which the tests can read with their colours.
- **Alternatives considered**: CSS borders and backgrounds on the zones, which change box sizes and would
  move text. One picture of the whole frame, which can't change colour per school without one picture
  for each, and prints less sharply.

## 2. Frame geometry

- **Decision**:

  | Part | Where | Size |
  | --- | --- | --- |
  | Parchment | Inside the border, 3–60 × 3–85 mm | Flat `#F6ECD4` |
  | Gold rule | Rectangle with its line centred 4 mm in from each edge | 0.3 mm |
  | Leaves | One in each corner, inside the square from 3.3 to 4.5 mm in from both edges | about 1.2 mm |
  | Title bar fill | From the gold rule to 13 mm down, between the gold rule's sides | Steel or school colour |
  | Front separators | Across the inside of the gold rule at 44.5, 61.5 and 78.5 mm | 0.15 mm |
  | Back separator | The same at 78.5 mm | 0.15 mm |
  | Art outline | Around the art zone, 5–58 × 14–38 mm, in the over layer | 0.2 mm |

- **Rationale**: text can sit anywhere from 5 mm in, so decoration lives only in the 3–5 mm band and the
  1 mm gaps between zones. The text nearest any decoration is:

  | Decoration | Nearest text | Clearance |
  | --- | --- | --- |
  | Gold rule, 4.15 mm at its inner edge | Any text at the 5 mm margin | 0.85 mm |
  | Leaf, 4.5 mm at most | The name's corner at 5 × 5 mm | 0.5 mm or more |
  | Separator at 44.5 mm | A roll heading, line box from 45 mm | 0.4 mm to the line box, about 0.9 mm to the letters |
  | Separator at 61.5 mm | Summary, line box from 62 mm | 0.4 mm to the line box, about 0.6 mm to the letters |
  | Separator at 78.5 mm | Footer, centred in 79–83 mm | about 1 mm to the letters |

  SC-005 is measured to the letters, the em box of each piece of text in the PDF, because that is what
  can touch a line on paper. A line box includes empty space above the letters.
- **Alternatives considered**: a separator under the art zone as well, which the art outline already
  gives. Bigger leaves, which would reach the 5 mm margin and touch the name.

## 3. Colours

- **Decision**: the colours in the spec, kept in one table in `frame.ts`: border `#3A2A1C`, parchment
  `#F6ECD4`, gold `#B08D3C`, body text `#2B2118`, circles `#FFFFFF` with a `#2B2118` outline, steel
  `#4F5B66` and the eight school colours.
- **Rationale**: measured contrast with white title text: steel 6.95, abjuration 6.88, conjuration 6.23,
  divination 6.26, enchantment 6.37, evocation 6.84, illusion 6.95, necromancy 7.58, transmutation 7.42.
  All are above the 4.5:1 that SC-003 needs. Body text on parchment is 13.40:1, above 7:1. Gold on
  parchment is 2.66:1, which is why gold is only used for decoration and outlines, never for words.
- **Alternatives considered**: a darker gold for readability, which isn't needed because no word is gold.

## 4. Icon format and storage

- **Decision**: 14 SVG files in `assets/icons/`, one per icon, each with a `0 0 24 24` view box and only
  shape elements filled with `currentColor`. `src/icons.ts` reads all of them once, checks them, and
  inlines an icon's shapes wherever it is drawn. Rules for the files are in
  [contracts/icons.md](./contracts/icons.md).
- **Rationale**: the product spec's folder list names `assets/icons/`, and separate files let the owner
  open and redraw an icon without reading code. `currentColor` lets one drawing be white in a title bar
  and dark brown on parchment. Inline shapes print as vectors and need no lookups between elements, which
  keeps every card self-contained. Fourteen small icons add little to a page of nine cards.
- **Alternatives considered**: path data as constants in TypeScript, which hides the art in code. One
  sprite with `<use>` links, which saves a little space but makes each card depend on another part of
  the page. An icon font, which needs a font tool and a licence check. A licensed icon set, ruled out in
  the spec's Assumptions.

## 5. Checking icon files

- **Decision**: `src/icons.ts` stops with one clear message if an icon is missing, isn't SVG, has the
  wrong view box, or contains text, pictures, links, scripts, styles or a colour other than
  `currentColor`. A test checks all 14, and that no two icons are drawn the same.
- **Rationale**: an icon is part of the tool, not of a deck, so a broken one is a fault to fix before any
  deck can print. Text in an icon would bring in a font the font check doesn't see, and a fixed colour
  would break white-on-colour title bars.
- **Alternatives considered**: a warning and a blank space, which would print cards with meaning missing.

## 6. Where icons go and their sizes

- **Decision**:

  | Icon | Where | Size | Colour |
  | --- | --- | --- | --- |
  | Action, bonus action or reaction | Before the action words, on their last line in the title bar | 2.6 mm | White |
  | Weapon or school | Before the type line text | 2.6 mm | `#2B2118` |
  | Concentration, ritual | Before the badge word | 2.6 mm | `#2B2118` |
  | Weapon or school, as the type icon | Centred in the art zone, with the word under it | 14 mm | `#2B2118` |

  A gap of 0.8 mm separates a small icon from its words, so type line text starts 3.4 mm further right
  than in step 5. A small icon sits 0.5 mm below the baseline, which centres it on the capital letters.
  An icon and the first word after it never split across lines. Badges are parchment with a 0.2 mm gold
  outline and dark text, 1 mm in from the art zone's top left corner.
- **Rationale**: the 7 pt line box is 2.84 mm tall. A 3 mm icon, the size first planned, would make the
  line taller and move the text in the type line and title bar. At 2.6 mm, placed as above, it fits inside
  the line box, so nothing but the type line's start moves. Measured: 22 capital Ws fit on a type line
  after the icon and 23 don't, and a 13-letter spell name fits beside "Level 1, action" without the action
  icon but not with it, so the fit check counts icons. 14 mm plus a 7 pt word fits the 24 mm art zone
  with room above and below.
- **Alternatives considered**: the school icon in the title bar, which crowds long spell names. The
  action icon in place of the words, which the spec doesn't allow. A 3 mm icon, which moves text.

## 7. Page CSS

- **Decision**: narrow the page style that gives every `path` no fill and a black 0.2 mm stroke, so it
  only applies to the page's cut marks, arrows and scales.
- **Rationale**: CSS outranks the fill and stroke written on an SVG shape. Left as it is, it would draw
  every icon and leaf as a thin black outline.
- **Alternatives considered**: inline `style` on every icon shape, which repeats itself and still loses
  to a more specific rule added later.

## 8. Text colour on title bars

- **Decision**: title bar text is white through the card's CSS, on both sides. The title bar fill is a
  shape in the under layer.
- **Rationale**: the fill must reach the gold rule, outside the 5 mm zone, which HTML in the zone can't
  do without moving text.

## 9. What stays the same

- **Decision**: zone positions, fonts, sizes, text, circles, numbers, page layout, picture backs, blank
  slots and the calibration deck. A PDF test compares the position of every piece of text and every
  circle with the step 5 output for the test deck and the starter wizard deck, within 0.1 mm. The step 5
  positions are kept in `tests/fixtures/step5-positions.json`, read from the step 5 PDFs. Only two things
  move, both on purpose: the type line's text, by 3.4 mm for its icon, and the word in the art zone, which
  is now under the type icon.
- **Rationale**: SC-001 and FR-022. Comparing whole pages would fail because colours change, so only
  positions are compared.

## 10. The missing-art warning

- **Decision**: "..., so the front shows the type icon and "Weapon" instead." (or "Spell").
- **Rationale**: FR-020 needs the warning to say the type icon is used, and keeping the word tells the
  three cases apart as before and keeps the message readable without knowing the icons.
