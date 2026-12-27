# Card Back Contract

What prints where, for people writing cards. Field names are in the
[file guide](../../002-card-data-loader/contracts/files.md).

## Rules back

Positions are millimetres from the card's top left corner. Every zone is 53 mm wide, from 5 to 58.

| Zone | Down | Prints | Size |
| --- | --- | --- | --- |
| `back title bar` | 5–10 | `name`, on one line | 10 pt Cinzel, or down to 8 pt for a long name |
| `back rules` | 11–78 | The parts below, from the top down | 7 pt |
| `back footer` | 79–83 | `id`, on one line | 6 pt |

The outer 3 mm is a flat `#3A2A1C` border, the same as on fronts.

| Part | Heading, in bold | Text |
| --- | --- | --- |
| Rules | none | `rules` |
| Scaling, if a spell has it | At higher levels | `scaling` |
| Components, for every spell | none | See below |
| Mastery, if a weapon has it | Only if you have Weapon Mastery | `mastery`, such as "Sap: On a hit, …" |

There is a 1.5 mm gap between parts. Line breaks in the text are kept. The zone holds 23 lines without
gaps, which is about 900 characters of rules on a spell with one line of scaling.

| `components` | Prints |
| --- | --- |
| `{ "v": true, "s": true, "m": null }` | Components: verbal, somatic |
| `{ "v": true, "s": false, "m": "a bit of sponge" }` | Components: verbal, material (a bit of sponge) |
| `{ "v": false, "s": false, "m": null }` | Components: none |

## Picture back

```json
"back": "art",
"backArt": "assets/art/back.png"
```

Every back shows the picture inside the same border, with no words. Use PNG, JPEG or WebP, at least
674 × 969 px. It fills 57 × 82 mm and is cropped evenly from both sides if its shape is
different. The border colour shows through any transparent parts.

If the picture can't be used, the whole deck prints rules backs, with a warning.
