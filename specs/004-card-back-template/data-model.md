# Data Model: Card Back Template

Card files don't change. Deck files gain one field.

## Deck

| Field | Accepts | Required |
| --- | --- | --- |
| `backArt` | a picture's path from the project folder | no |

As with a card's `art`, a blank path counts as left out. Any other type of value is an error. The field is
only used when `back` is `art`.

## Rules back

The words on one back, before any layout. The wording rules are in
[contracts/card-back.md](./contracts/card-back.md).

| Field | Contents |
| --- | --- |
| `name` | The card's name |
| `parts` | 1 to 3 parts, in order. Each has text, and a heading if it needs one |
| `id` | The card's ID |

## Back picture

| Field | Contents |
| --- | --- |
| `data` | The file's contents, with its format: PNG, JPEG or WebP |
| `width`, `height` | Pixels, as read by the browser |

| State, with `"back": "art"` | Backs | Message |
| --- | --- | --- |
| No `backArt` | Rules | Warning: none given |
| File not found | Rules | Warning: not found |
| Not a PNG, JPEG or WebP picture, or damaged | Rules | Warning: can't be read |
| Under 674 px wide or 969 px high | Picture | Warning: size, and size needed |
| Large enough | Picture | None |

With `"back": "rules"`, backs are always rules backs, and there is no message about `backArt`.

## Problem

The same as in step 3, but a zone now includes its side:

| Side | Zones, from top to bottom |
| --- | --- |
| Front | `front title bar`, `front art`, `front type line`, `front rolls`, `front text`, `front footer` |
| Back | `back title bar`, `back rules`, `back footer` |

## States of a run

The states are the same as in [step 3](../003-card-front-template/data-model.md#states-of-a-run). The kind of
back is chosen after the deck is loaded and before pages are drawn.
