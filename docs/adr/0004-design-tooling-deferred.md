# 0004 — Design-tool authoring deferred for the greenfield release

**Status:** accepted · 2026-12-13

## Context

The project rule is that UI is authored in FigCraft, exported as `.fig`, imported
into Figma, and implemented from the Figma frame. This release is a greenfield
POS with no existing Figma file, and the lifecycle's stage 3 produced a design
doc with wireframes, tokens, page inventory, and accessibility requirements.

## Decision

Ship this release from `.scratch/pos-core/design.md` (wireframes + tokens) and
reuse those tokens directly in Tailwind. Before the next UI change, author the
core screens in FigCraft, export one `.fig`, import it into the project's Figma
file, and treat that file as the design of record.

## Consequences

- Delivery is not blocked on a design-tool round trip for screens that have no
  prior art.
- The design doc is the single reference for `ui-review`; it must stay fresh.
- Risk: no pixel-level design file for this release; `ui-review` verifies against
  wireframes and tokens instead of frames. Accepted by the product owner because
  the release is an MVP with no branding yet.
