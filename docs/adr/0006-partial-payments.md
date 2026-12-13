# 0006 — Partial payments instead of per-item split bill

**Status:** accepted · 2026-12-13

## Context

Guests sharing a table often pay separately. The two common shapes are "split
evenly / by amount" and "each guest pays for the items they ordered". The second
needs a payments-to-order-items allocation table, per-item paid state, and
receipts that list only one guest's items.

## Decision

Support repeated partial payments against one order (`Payment` rows) until the
sum reaches the total. The order stays open until fully paid, each payment
records its method, cashier, and shift, and the receipt shows the payment list.
Per-item allocation is out of scope.

## Consequences

- "Bayar Rp 100.000 dulu, sisanya nanti" and "tiga orang patungan" both work with
  one table and no allocation UI.
- Staff cannot print a receipt containing only guest A's items; they can print
  the order receipt plus a payment breakdown. Acceptable for this segment.
- Upgrade path: add `PaymentAllocation(paymentId, orderItemId, qty)` and derive
  per-item paid state; existing payments remain valid.
