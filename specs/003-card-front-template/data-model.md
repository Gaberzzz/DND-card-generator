# Data Model: Card Front Template with Circles

Card and deck files keep the format from
[step 2](../002-card-data-loader/data-model.md). This describes what is made from them.

## Front

The words in each zone of one card, before any layout. The wording rules are in
[contracts/card-front.md](./contracts/card-front.md).

| Field | Contents |
| --- | --- |
| `name` | The card's name |
| `action` | One line for a weapon. Two for a spell: level, then action type or casting time |
| `badges` | "Concentration", "Ritual", both or neither |
| `artLabel` | "Weapon" or "Spell", shown when there is no usable picture |
| `typeLine` | The card's `typeLine` |
| `rolls` | 0 to 2 roll displays |
| `text` | The lines of the text zone, in order |
| `footer` | Range, and for a spell also area and duration |

## Roll display

| Field | Contents |
| --- | --- |
| `heading` | Such as "To hit" or "Fire damage" |
| `before` | Count and label, such as "3 darts,"; empty without a `count` |
| `dice` | Such as `d20`, `1d8`, `1d4 + 1` or `DC` |
| `circle` | Whether a circle follows. A `+` is printed before it, except after `DC` |
| `after` | "each" with a `count`, otherwise empty |
| `label` | The formula, "no bonus" or "always hits" |

## Picture

| Field | Contents |
| --- | --- |
| `data` | The file's contents, with its format: PNG, JPEG or WebP |
| `width`, `height` | Pixels, as read by the browser |

| State | Shown | Message |
| --- | --- | --- |
| No `art` in the card | Card type in words | Warning: none given |
| File not found | Card type in words | Warning: not found |
| Not a PNG, JPEG or WebP picture, or damaged | Card type in words | Warning: can't be read |
| Under 626 px wide or 284 px high | The picture | Warning: size, and size needed |
| Large enough | The picture | None |

## Printed card

One copy of a card. `qty: 3` gives three in a row. Its place in that list decides its sheet and position,
using step 1's rules. Checks run on the first copy only. The list has 1 to 900 entries.

## Problem

The same as in step 2: a file, a field and a message. For text that doesn't fit, the field is the zone:
`title bar`, `art`, `type line`, `rolls`, `text` or `footer`.

## States of a run

```text
options checked → deck loaded → pages drawn → checks made → PDFs made in memory → files saved
       |               |                          |                 |                  |
       +---------------+----------- any error ----+-----------------+------------------+
                                        |
                       nothing saved, earlier files kept, exit code 1
```

Data errors stop the run before anything is drawn, so fit errors appear only once the data is right.
