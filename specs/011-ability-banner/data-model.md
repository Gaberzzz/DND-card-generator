# Data Model: Ability Banner

What people write is in [contracts/files.md](./contracts/files.md). This file covers the rules and how the data
moves through a run.

## New card fields

| Field | Shape | On | Rule |
| --- | --- | --- | --- |
| `abilityKind` | `triggered` or `passive` | Magic items, feats, class features | Required when `actionType` is `null` and there is no `activationTime`. Refused otherwise |
| `condition` | text | Every card type | Required when the card is triggered. Optional otherwise. Must start with "while " when the card is passive |

Weapons always have an action, and spells an action or a casting time, so `abilityKind` isn't one of their fields.
It is refused on them like any unknown field.

Rules between fields run even when another field is wrong, as existing ones do. A card with a wrong `actionType`
gets only that error, because its kind isn't known.

## Ability kind

| Card | Kind |
| --- | --- |
| `actionType` is `action` or `bonus` | active |
| `actionType` is `reaction` | triggered |
| A spell with no `actionType`, or any card with an `activationTime` | active |
| Anything else | its `abilityKind` |

`uses` no longer plays a part.

## Front

`describeFront` loses `action` and gains a banner. `look` says how it is drawn and holds no printed words.

| Before | After |
| --- | --- |
| `action`: the words at the right of the type line | `banner.words`: "Action", "Bonus action", "Reaction", "Trigger", "Passive" or the longer time |
| | `banner.condition`: the card's `condition`, "always on" for a passive card without one, or left out |
| `look.actionIcon`, optional | `look.bannerIcon`, optional: `action`, `bonus`, `reaction`, `trigger` or `passive` |
| | `look.kind`: `active`, `triggered` or `passive` |

The banner doesn't depend on the character, so blank and filled decks give the same one.

## Supplied data

- 30 cards gain `abilityKind`: spec table A, 11 triggered and 19 passive.
- 33 cards gain `condition`: 17 from table A, 6 from table B and 10 from table C.
- 32 cards get a new `summary`, listed in [research.md](./research.md#8-new-summaries).
- No card's `rules`, `rolls`, `uses` or `art` changes.
