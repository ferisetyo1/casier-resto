# 0005 — One option per order line, not modifier groups

**Status:** accepted · 2026-12-13

## Context

Restaurant menus often need multi-select modifiers ("extra cheese + extra
bacon", "no onion + no garlic") grouped with min/max rules. That is a full
modifier engine: groups, options, selection rules, per-option deltas, ordering,
and a join table on every order item.

## Decision

Each menu item carries a flat list of mutually exclusive options with an optional
price delta, and each order line stores at most one chosen option as a snapshot.
Free-text per-item notes carry the rest ("tanpa bawang").

## Consequences

- Covers the highest-frequency cases in this segment: spice level, hot/iced,
  size, and single paid add-ons, with one column instead of three tables.
- Cannot express "add two different paid toppings" — the guest writes it in the
  note and the cashier prices it manually. Upgrade path: add `ModifierGroup` and
  `OrderItemModifier` tables; the snapshot columns stay valid.
- Keeps the guest UI to one tap per item, which matters more than combinatorial
  correctness for an MVP.
