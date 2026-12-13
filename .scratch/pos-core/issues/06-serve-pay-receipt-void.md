# 06: Kasir marks served, takes payment, prints and reprints receipts, voids

**What to build:** A ready order can be served, paid by cash (with change) or
QRIS, and printed as an 80 mm receipt. Paid orders are immutable and reprintable.
An unpaid mistake can be voided with a reason.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] A ready order shows "Antar" and moves to `served` on tap
- [ ] `/pos/order/[id]/pay` offers cash and QRIS; cash requires tendered ≥ total and shows the change live
- [ ] Paying writes method, tendered, change, and `paidAt` in one conditional update; a second attempt is refused as already paid
- [ ] `/print/receipt/[code]` renders an 80 mm receipt with items, subtotal, service, PPN, total, tender, change, and a print button; it is reprintable for paid orders only
- [ ] Void requires a reason of at least 3 characters and keeps the order visible as void with its reason
- [ ] A paid or void order is read-only: item editing and sending are refused server-side
- [ ] Illegal transitions (paid→served, void→paid) are refused by the same guard the tests cover
