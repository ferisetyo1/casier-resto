# 04: Kasir builds an order, sends it to the kitchen, prints the kitchen ticket

**What to build:** A cashier starts an order for a table or takeaway, adds menu
items with quantity and notes, sees live totals with service and PPN, and sends
it. The order leaves `open`, appears as `queued`, and a printable kitchen ticket
is available.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] `/pos` shows active orders grouped by status with a count badge, and an empty state when none
- [ ] New order offers tables from the database plus a takeaway option
- [ ] Menu picker filters by category and shows price; tapping adds to the cart
- [ ] Cart supports quantity steppers and per-item notes, and removing the last item is possible
- [ ] Totals recompute on every change as `subtotal → service → PPN → total`, matching the pricing tests
- [ ] Send to kitchen writes order + items + totals in one transaction and returns a code like `A1-014`
- [ ] `/print/kitchen/[code]` renders an 80 mm ticket with table, code, items, notes, and a print button
- [ ] Sending an empty cart fails with a visible message; sending a paid order fails
