# D&D Card Generator

## Read before specifying, planning or implementing

- `.specify/memory/constitution.md`: the project's principles and quality gates.
- `docs/product-spec.md`: the full product spec, including dimensions, card fields, options, test
  cards and build order.
- `specs/<feature>/`: the spec, plan and tasks for the feature being worked on, once they exist.

## Which document wins

1. The constitution wins over everything else.
2. A feature's own spec wins over the product spec for that feature.
3. The product spec covers the rest.

When a feature spec changes a decision in the product spec, update `docs/product-spec.md` in the
same change. Point out conflicts between documents instead of silently picking one.

## Working by feature

Run `/speckit-specify` once per step in the product spec's "Build order", and leave the other
steps out of that feature's scope.
