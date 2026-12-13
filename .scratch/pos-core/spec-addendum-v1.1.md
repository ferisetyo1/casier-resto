# Spec addendum — pos-core v1.1 (common restaurant-POS features)

**Status:** ready-for-agent · 2026-12-13
**Source:** `.scratch/pos-core/discovery.md`, market research on restaurant POS
feature sets (Digisentra 2026, Qasio 2026, Toast 2026, DoorDash 2026).

## Why this addendum exists

The v1 spec covers the paper-replacement core. Comparable Indonesian restaurant
POS products all ship a second tier of table-stakes features that staff expect on
day one. This addendum adds them without widening the product into inventory,
payroll, or multi-outlet.

## Added user stories (43–62)

43. As a Kasir, I want an order to be Dine-in, Takeaway, or Delivery so that service charge and receipts are right.
44. As a Kasir, I want to record a delivery customer's name, phone, and address so that the runner knows where it goes.
45. As a Kasir, I want required menu options (spice level, hot/iced, size) with their own price so that "pedas 2, tambah telur" is priced and printed correctly.
46. As a Kasir, I want to search the menu by name so that I stop scrolling at rush hour.
47. As a Kasir, I want to apply a discount by percent or rupiah with a reason so that promos and comps are recorded, not improvised.
48. As a Kasir, I want to see the discounted subtotal, service, PPN, and total so that the guest sees the arithmetic.
49. As a Kasir, I want to move an open order to another table so that a guest who moves keeps one bill.
50. As a Kasir, I want to merge two open orders from the same table group so that one group pays one bill.
51. As a Kasir, I want a table map with each table's live status so that I can seat guests without walking the floor.
52. As a Kasir, I want to take a partial payment and keep the order open until the rest is paid so that split bills work.
53. As a Kasir, I want every payment (cash or QRIS), void, and discount attributed to me and my shift so that the owner can reconcile.
54. As a Kasir, I want to open a shift with opening cash and close it with counted cash so that the drawer variance is known.
55. As Dapur, I want the queue filtered by station (kitchen or bar) and each category routed to its station so that the bar does not read food tickets.
56. As Dapur, I want each ticket to show its station and item options so that I cook the right thing.
57. As a Pelanggan, I want to choose options for my item (pedas, es/panas) before adding it so that my order is right.
58. As a Pelanggan, I want to search the menu so that I find my drink fast.
59. As a Pelanggan, I want a "Panggil pelayan" and "Minta bill" button so that I do not have to wave.
60. As a Kasir, I want to see guest service requests on the board so that nobody waits unseen.
61. As a Pemilik, I want an audit log of voids, discounts, and payments with the staff name so that shrinkage is traceable.
62. As a Pemilik, I want the daily report to include discounts and shift cash variance so that the numbers reconcile.

## Implementation decisions (delta)

**Order types.** `Order.type` enum `DINE_IN | TAKEAWAY | DELIVERY`, default
`DINE_IN` when a table is chosen, else `TAKEAWAY`. Dine-in is the only type with
a table and with service charge; takeaway and delivery get `servicePercent = 0`
snapshotted on the order. Delivery adds `customerName`, `customerPhone`,
`deliveryAddress`.

**Menu options (one option per line).** `MenuOption { menuItemId, name,
priceDelta, sortOrder }` — a flat option list per item (e.g. "Pedas 0/1/2",
"Tambah Telur +5.000", "Es/Panas"). Selecting one is required only when the item
has options; the chosen option is snapshotted into `OrderItem.optionName` and
`optionPriceDelta` is folded into `priceSnapshot`. Multi-select modifier groups
are explicitly out of scope (ADR 0005).

**Discount.** `Order.discountType` `NONE|PERCENT|AMOUNT`, `discountValue`,
`discountAmount`, `discountReason`. Discount applies to the subtotal before
service and PPN; the pricing function takes it as an input so one function owns
all money. Void/discount require a reason.

**Payments.** `Payment { orderId, method, amount, staffId, shiftId, createdAt }`.
An order is `PAID` when the sum of payments ≥ total; partial payments leave it
`SERVED` (or `READY`) and are listed on the order. Cash tendered on the final
payment still produces the change; earlier cash payments record amount only.
`Order.paidAmount` becomes the sum of payment amounts.

**Shift.** `Shift { id, staffId, openingCash, openedAt, closingCash,
closedAt, expectedCash, difference }`. One open shift per staff at a time. Cash
payments link to the open shift; closing computes expected cash =
openingCash + cash payments − cash change and stores the counted variance.

**Stations.** `Category.station` enum `KITCHEN | BAR`. `OrderItem.station`
snapshotted at order creation. KDS has station tabs; the kitchen ticket prints
the station. Default routing: drinks category → BAR, everything else → KITCHEN.

**Floor.** `/pos/tables` shows every table with its live state (free, open
order, waiting payment, ready to serve) and elapsed time. `moveOrder` updates
`tableId`; `mergeOrders` moves items of the source into the target, recalculates
totals, then voids the source with reason `Digabung ke <code>`.

**Service requests.** `ServiceRequest { tableId, type: CALL|BILL, status:
OPEN|DONE, createdAt }`, created from the guest page, listed on `/pos` and
`/pos/tables`, resolved by any staff member.

**Audit log.** `AuditLog { staffId, action, entity, entityId, detail, createdAt }`
written transactionally for `order.create`, `order.send`, `order.pay`,
`order.void`, `order.discount`, `order.move`, `order.merge`, `shift.open`,
`shift.close`, `settings.update`, `menu.*`. Read at `/admin/audit`.

**Search.** Server-side name search on the POS menu picker and guest menu
(`contains`, case-insensitive) — no index needed at this data size.

## Testing decisions (delta)

- `pricing`: discount percent/amount, discount larger than subtotal clamps to
  subtotal, service is computed after discount, takeaway has zero service.
- `payments`: `remaining(total, payments)`, `isFullyPaid`, change on the last
  cash payment, overpayment refused.
- `order-status`: merge/void paths keep the machine legal.
- API seam: partial payment leaves the order unpaid; the final payment closes it.

## Out of scope (unchanged plus)

- Per-item split bill ("guest A pays the nasi goreng") — partial payment covers
  the common case; item-level allocation needs a payments-to-items join (ADR 0006).
- Multi-select modifier groups, combo packages, per-channel price lists.
- Stock/inventory, recipes, and purchase orders.
- Delivery-platform integrations (GoFood/GrabFood/ShopeeFood).
- Offline mode and real QRIS settlement.
