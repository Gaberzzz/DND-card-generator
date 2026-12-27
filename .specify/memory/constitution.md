# D&D Card Generator Constitution

## Core Principles

### I. Print Alignment Comes First

- Every back MUST land behind its own front in every supported paper size, card size and flip setting,
  including on a part-filled last sheet.
- Standard cards MUST measure 63 × 88 mm. The only other card size allowed is mini: the standard card
  scaled evenly to 75%, 47.25 × 66 mm, with nothing else changed. Page sizes MUST be exact. Layout MUST be positioned in
  millimetres.
- Every card MUST keep a border in one shared colour, 3 mm on a standard card and 2.25 mm on a mini
  card. Text MUST stay at least 5 mm from the edge of a standard card and 3.75 mm from the edge of a
  mini card, so small printer drift does no visible harm.
- Manual double-sided printing MUST work as well as automatic duplex. Fronts and backs MUST be
  available as separate files, and every page MUST carry a sheet label outside the cards.
- Mirroring and placement logic MUST live in one place that every output uses.

Rationale: a double-sided print that doesn't line up makes the card design useless.

### II. A Bad Deck Never Prints

- All input MUST be validated against the schema before rendering.
- Any error MUST stop the run with a non-zero exit code, and that run MUST write no PDF.
- Text that overflows its zone MUST be an error, never clipped or hidden.
- An error MUST say where the problem is: the file and field for bad data, or the card, zone and
  overflow in millimetres for text.
- Problems that still leave a usable card, such as missing or low-resolution art, MUST be warnings.

Rationale: a mistake found on screen is free, while one found on paper costs ink, card stock
and trust in the card at the table.

### III. Readable by a New Player

- Card types that share a front template MUST keep each kind of information in the same place.
- Every circle MUST follow a printed `+` or `DC` and have a label saying what goes in it.
- Body text MUST be at least 7 pt and labels at least 6 pt on a standard card, and 5.25 pt and 4.5 pt
  on a mini card, which is the same card scaled to 75%. Text MUST NOT be shrunk below these
  sizes to fit; shorten the wording instead.
- Meaning MUST NOT depend on colour alone. Cards MUST work in black and white.
- Decoration MUST give way to legibility when the two conflict.

Rationale: the cards exist so that someone new to the game can find the right roll quickly.

### IV. Cards Hold Rules, Decks Hold Characters

- Card files MUST NOT contain values that belong to a specific character.
- The same card file MUST print blank or filled in without being edited.
- Character-dependent values MUST be written as formulas and calculated from the deck's character.
- Every card and deck MUST declare its rules edition, and a deck MUST NOT mix editions.
- Adding a card of an existing type MUST need only new data and optional art, with no code change.

Rationale: keeping the two apart gives each rule one source, reusable by any character.

### V. Same Input, Same Cards

- The same deck, options, art and locked dependencies MUST produce the same visible pages.
- Fonts, icons and frame art MUST be bundled locally. A run MUST NOT need network access.
- Dependency versions MUST be locked, including the version of Chromium used for printing.
- The generator MUST NOT silently substitute a font or change a card's content. Any fallback, such
  as a type icon replacing missing art, MUST be reported.

Rationale: fronts and backs may be printed in separate passes, and replacement cards may be
printed months later. They still have to match.

### VI. Prove It With Tests, Then Paper

- Placement, page order, formula results and validation MUST have automated tests.
- PDF tests MUST inspect the generated files, including page count, page size and page order.
- Each supported roll kind MUST be covered by at least one test card.
- A bug fix MUST include a test that fails without the fix.
- Changes to page geometry, mirroring or print settings MUST also pass a two-sheet manual
  double-sided test print, with drift inside the card's border. Each card size needs its own test
  print before cards of that size are printed for use.
- A physical check that has not been done MUST be reported as not done, never as passed.

Rationale: automated tests catch most mistakes, but only paper shows how a real printer behaves.

## Technical and Content Constraints

- **Stack:** the generator is a TypeScript command-line tool. It lays cards out in HTML and CSS and
  prints them with Playwright's Chromium.
- **Simplicity:** each new dependency or abstraction MUST serve a current requirement. The data
  model MUST leave room for new card types, but unused features MUST NOT be built in advance.
- **Scope:** weapon, spell, magic item, feat and class feature cards on A4 or US Letter, in standard or
  mini size. Each card type MUST have its own specification before it is built. Conditions, monsters, a
  visual editor and print-shop bleed files are out of scope until a later specification adds them.
- **Rules text:** 2024 rules text MUST come from SRD 5.2.1 or be an original summary. Text from
  other published books MUST NOT be copied.
- **Attribution:** the README MUST carry the CC-BY-4.0 credit for SRD content.
- **Artwork:** frame art MUST be original. Logos and layouts MUST NOT be copied from existing card
  games. Card art MUST be original or licensed for this use, with its source recorded.

## Development Workflow and Quality Gates

1. Features follow the Spec Kit order: specify, plan, tasks, implement. Exact dimensions, colours,
   fields and options belong in the feature specification unless this document fixes them.
2. Every plan MUST include a Constitution Check that covers each principle. An exception MUST be
   written in the plan with its reason and the simpler option that was rejected.
3. Page layout, mirroring and the calibration sheet MUST be built and pass their automated tests
   before card design work starts. They MUST pass a physical test print before any real cards are
   printed for use. Until then, every feature that changes visible card layout MUST report the print
   test as not done.
4. Before a change is merged, type checks and all automated tests MUST pass.
5. A change to visible card layout MUST be checked by looking at the rendered front and back.
6. A change to the card or deck format MUST update the schema, the affected data files and the
   tests together.

## Governance

- **Authority:** this constitution takes precedence over other project documents. If a
  specification, plan or task conflicts with it, fix that document or amend the constitution first.
- **Amendments:** an amendment MUST state what changes and why, list any existing work that needs
  updating, and be approved by the project owner.
- **Versioning:** versions follow semantic versioning. MAJOR removes or redefines a principle in an
  incompatible way, MINOR adds a principle or materially expands guidance, and PATCH clarifies
  wording without changing meaning.
- **Compliance:** every plan and every review before merging MUST check compliance with these
  principles. Unexplained violations block the merge.

### Amendments

- **1.1.0 (2026-12-25):** card design may start before the physical test print, which is now required
  before real cards are printed for use. The project owner asked for this because no printer is
  available, and automated tests already check positions in the generated PDFs. The remaining risk is
  rework if paper shows a layout problem. Updated to match: the product spec's build order, and the
  spec, plan and tasks of `001-print-layout-calibration`. This is a MINOR version because it changes
  when a check happens, and no principle changes.

- **1.2.0 (2026-12-26):** an optional mini card size is allowed: the standard card scaled evenly to
  75%, 47.25 × 66 mm, printed twelve to a sheet in 3 columns and 4 rows. On a mini card the border is
  2.25 mm, text stays 3.75 mm from the edge, body text is at least 5.25 pt and labels at least 4.5 pt.
  The project owner asked for more cards per sheet; four rows of 63 × 88 mm cards don't fit on A4 or
  Letter. Standard cards keep every earlier limit and stay the default. The remaining risk is that mini
  text is harder to read and mini backs have less room for drift, so the mini layout needs its own
  physical test print. Updated to match: `specs/007-mini-card-layout` and the product spec. This is a
  MINOR version because it widens guidance and removes no principle.

- **1.2.1 (2026-12-26):** mini cards print sixteen to a sheet in 4 columns and 4 rows, not twelve in 3
  columns, because four mini cards are as wide as three standard ones. The project owner asked for this
  after seeing a 3 × 4 sheet. No rule changes: the size, border, text inset and type sizes of 1.2.0 stay.
  Updated to match: `specs/007-mini-card-layout`, the README and the product spec. This is a PATCH
  version because it corrects the layout described in the 1.2.0 entry and no principle changes.

- **1.3.0 (2026-12-27):** magic item, feat and class feature cards are in scope, and the "Version 1
  scope" line is now "Scope". The project owner asked for this because magic item cards are built, and
  feats and class features are the next card types they want. Feats and class features have no
  specification yet, so nothing about their fields or layout is decided. Updated to match: the product
  spec and `specs/008-magic-item-cards/spec.md`. No existing cards or code need changing. This is a MINOR
  version because it widens the scope and changes no principle.

**Version**: 1.3.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-27
