# Banner Contract

What prints where. This replaces the `art` and `type line` rows of the
[front contract](../../003-card-front-template/contracts/card-front.md). Positions are millimetres from the top left
corner of a standard card. Mini cards scale all of it to 75%.

## Zones

| Zone | Down | Across | Prints |
| --- | --- | --- | --- |
| `art` | 11–33 | 5–58 | As before, badges included |
| `ability banner` | 33–38 | 5–58 | Icon and words, then the condition, on one line |
| `type line` | 39–44 | 5–58 | As before on the left, and nothing on the right |

## Banner

| Part | Size and place |
| --- | --- |
| Icon | 2.6 mm, starting 1.2 mm from the left edge, 0.8 mm before the words |
| Words | 7 pt bold |
| End of the tag | 1.2 mm after the words |
| Condition | 7 pt regular, starting 1.2 mm after the tag and ending at least 1 mm before the right edge |

| Kind | Tag | Rest | Edge, inside the zone |
| --- | --- | --- | --- |
| `active` | `#2B2118`, white text | `#2B2118`, white text | none |
| `triggered` | `#2B2118`, white text | `#FFFFFF`, `#2B2118` text | 0.3 mm `#2B2118` |
| `passive` | no fill, `#2B2118` text | no fill, `#2B2118` text | 0.2 mm `#B08D3C` |

| Card | Icon | Words | Condition |
| --- | --- | --- | --- |
| `actionType` `action` | `action` | Action | `condition`, if any |
| `actionType` `bonus` | `bonus` | Bonus action | `condition`, if any |
| `actionType` `reaction` | `reaction` | Reaction | `condition` |
| `activationTime`, or a spell with no `actionType` | none | The time, with a capital | `condition`, if any |
| `abilityKind` `triggered` | `trigger` | Trigger | `condition` |
| `abilityKind` `passive` | `passive` | Passive | `condition`, or "always on" |

## Icons

Two names join the Action group of the [icon contract](../../006-high-fantasy-style/contracts/icons.md), and follow its
rules:

| Name | Drawing | Means |
| --- | --- | --- |
| `trigger` | Lightning bolt | Use it when something happens |
| `passive` | Check mark | Works by itself |

`action`, `bonus` and `reaction` keep their drawings and now show in the banner.

## Art

PNG, JPEG or WebP, at least 626 × 260 px. Cropping works as before, for a 53 × 22 mm space.
