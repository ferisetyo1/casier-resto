# 07: Guest self-orders from the table QR

**What to build:** A guest scans the table QR, sees the available menu, builds a
cart with notes and an optional name, submits, and lands on a status page that
follows the order to served. Their order appears in the kitchen queue and on the
cashier board as a self-order.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] `/[qrToken]` renders the restaurant name, the table code, available items by category, and prices; no login
- [ ] An unknown or regenerated token shows a clear "QR tidak berlaku" screen
- [ ] Cart sheet supports quantity steppers and per-item notes; submitting shows the order code and total
- [ ] `POST /api/self-order/[qrToken]` validates items (qty 1–50, note ≤ 200 chars), rejects unavailable items with 409, computes prices server-side, and creates a `queued` order with `source: SELF`
- [ ] The guest order shows on `/kitchen` and `/pos` with its source visible
- [ ] `/[qrToken]/status/[code]` shows status and items, polling every 5 s, and refuses a code from another table
- [ ] The guest page and cart are usable one-handed at 360 px and with keyboard only
