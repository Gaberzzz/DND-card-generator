# Data Model: High Fantasy Frame Art, Icons and Colours

**Date**: 2026-12-26 | **Plan**: [plan.md](./plan.md)

The card and deck formats don't change. Everything here is worked out from fields that card files
already have: `type`, `school`, `actionType` and `concentration` and `ritual`.

## Title bar colour

The key comes from the card, and the colour from one table in `src/templates/frame.ts`.

| Key | When | Colour |
| --- | --- | --- |
| `weapon` | `type` is `weapon` | `#4F5B66` |
| `abjuration` … `transmutation` | `type` is `spell`, by `school` | See spec FR-009 |

A card's front and rules back use the same key.

## Other colours

| Name | Colour | Used for |
| --- | --- | --- |
| Border | `#3A2A1C` | The 3 mm border on every front and back |
| Parchment | `#F6ECD4` | The card body, badges |
| Gold | `#B08D3C` | Gold rule, leaves, separators, art outline, badge outline |
| Ink | `#2B2118` | Body text, icons on parchment, circle outlines, numbers |
| White | `#FFFFFF` | Title bar text and icons, circles |

## Icon names

Each name is one file, `assets/icons/<name>.svg`.

| Group | Names | Chosen by |
| --- | --- | --- |
| Card type | `weapon` | `type` is `weapon` |
| School | `abjuration`, `conjuration`, `divination`, `enchantment`, `evocation`, `illusion`, `necromancy`, `transmutation` | `school` |
| Action | `action`, `bonus`, `reaction` | `actionType`; none when a spell uses `castingTime` instead |
| Badge | `concentration`, `ritual` | `concentration`, `ritual` |

The type icon for a card is `weapon` or its school's name.

## Front description

`describeFront` gains one field. Everything else stays the same, so the words printed don't change.

| Field | Type | Holds |
| --- | --- | --- |
| `look.bar` | title bar key | `weapon` or the school |
| `look.typeIcon` | icon name | `weapon` or the school |
| `look.actionIcon` | icon name, optional | `action`, `bonus` or `reaction`; left out for a longer casting time |

Badges stay a list of words, `Concentration` and `Ritual`, and each word has its own icon. The character
check reads every printed word in the description, and leaves out `look`, which holds no printed words.

## Back description

`describeBack` gains `bar`, the same title bar key as the front.

## Frame geometry

Millimetres from the card's top left corner. Details and clearances are in
[research.md](./research.md#2-frame-geometry).

| Part | Fronts | Rules backs | Picture backs, blank slots, calibration |
| --- | --- | --- | --- |
| Border, 0–3 mm | Yes | Yes | Border only, as before |
| Parchment | Yes | Yes | No |
| Gold rule at 4 mm, leaves | Yes | Yes | No |
| Title bar fill, 4–13 mm | Yes | Yes | No |
| Separators at 44.5, 61.5, 78.5 mm | Yes | Only 78.5 mm | No |
| Art outline, over the art | Yes | No | No |

## Icon file

See [contracts/icons.md](./contracts/icons.md). `src/icons.ts` turns each file into the shapes inside its
`<svg>` element, checked once per run.
