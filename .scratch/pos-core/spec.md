# Spec: pos-core

**Status:** ready-for-agent
**Source:** `.scratch/pos-core/discovery.md`

## Problem Statement

A small restaurant takes orders on paper. Tickets get lost between the floor and
the kitchen, guests wait to order or pay, and revenue cannot be reconciled at
closing. Staff already own phones, a tablet, and an 80 mm thermal printer, and
want the paper workflow replaced without a subscription or a print driver.

## Solution

One responsive web app with four surfaces behind one domain model:

- **POS (Kasir)** — pick a table or takeaway, add menu items with notes, send to
  kitchen, take payment, print receipt.
- **Dapur** — live queue of queued orders, oldest first, per-item ready toggles,
  printable kitchen ticket.
- **Self-order (Pelanggan)** — open `/{qrToken}` from a table QR, browse the
  available menu, build a cart, submit; it lands in the same queue.
- **Pemilik** — menu and table management, staff accounts, tax/service settings,
  daily report.

Orders are the single source of truth; every surface reads the same order rows.

## User Stories

1. As a Kasir, I want to log in with a PIN so that only staff can open the POS.
2. As a Kasir, I want the app to remember my session so that I do not re-enter my PIN on every screen.
3. As a Kasir, I want to see every active order grouped by status so that I know what is open.
4. As a Kasir, I want to start an order for a specific table so that the receipt and kitchen ticket name the table.
5. As a Kasir, I want to start a takeaway order without a table so that walk-in pickups are handled.
6. As a Kasir, I want to add menu items with quantity and a per-item note ("no sambal") so that the kitchen gets the exact instruction.
7. As a Kasir, I want to remove or reduce an item before sending so that a mis-tap is correctable.
8. As a Kasir, I want the subtotal, service charge, tax, and total to update as I edit so that I never do arithmetic by hand.
9. As a Kasir, I want to send an open order to the kitchen so that Dapur sees it and a kitchen ticket can be printed.
10. As a Kasir, I want to add items to an order that is already queued so that a second round is possible.
11. As a Kasir, I want to mark a ready order as served so that the board reflects the floor.
12. As a Kasir, I want to take payment by cash with an amount tendered and see the change so that cash handling is exact.
13. As a Kasir, I want to record a QRIS payment by method without a gateway so that the day's totals are right.
14. As a Kasir, I want to print an 80 mm receipt after payment so that the guest gets proof of purchase.
15. As a Kasir, I want to reprint a receipt for a paid order so that a lost copy is recoverable.
16. As a Kasir, I want to void an unpaid order with a reason so that mistakes do not pollute revenue.
17. As a Kasir, I want a paid order to be immutable so that a closed sale cannot silently change.
18. As Dapur, I want the kitchen screen to show queued and preparing orders oldest first so that nothing waits unseen.
19. As Dapur, I want to tick individual items ready so that partial plates can leave while others cook.
20. As Dapur, I want an order to turn ready when all its items are ready so that the Kasir knows to serve it.
21. As Dapur, I want to see item notes in large text so that "no onion" is not missed.
22. As Dapur, I want to print a kitchen ticket for an order so that the line cook can work from paper.
23. As Dapur, I want the queue to refresh without a reload so that a new order appears within seconds.
24. As a Pelanggan, I want to scan a table QR and land on that table's menu with no login so that ordering takes one step.
25. As a Pelanggan, I want to see only available items, grouped by category, with prices so that I order what exists.
26. As a Pelanggan, I want to build a cart and adjust quantities before submitting so that I can change my mind.
27. As a Pelanggan, I want to add a note and an optional name to my order so that the kitchen and the runner can identify it.
28. As a Pelanggan, I want confirmation with an order code after submitting so that I know it was received.
29. As a Pelanggan, I want to watch my order's status on the same page so that I know when it is being prepared and ready.
30. As a Pelanggan, I want an invalid or revoked QR to show a clear error so that I know to call a waiter.
31. As a Pemilik, I want to create and edit menu categories and items with price and availability so that the menu is current.
32. As a Pemilik, I want to mark an item unavailable so that it disappears from new orders but stays on existing ones.
33. As a Pemilik, I want to create tables and regenerate their QR token so that a leaked QR can be revoked.
34. As a Pemilik, I want to set restaurant name, address, service %, and PPN % so that totals and prints are correct.
35. As a Pemilik, I want to create staff accounts with a role and PIN so that each person has their own login.
36. As a Pemilik, I want to deactivate a staff account so that a leaver loses access immediately.
37. As a Pemilik, I want a daily report of orders, revenue by method, and voids so that closing the day is a number, not a guess.
38. As a Pemilik, I want to see which items sold the most today so that I can plan prep.
39. As any staff member, I want a role-appropriate navigation so that the Kasir cannot change prices.
40. As any staff member, I want forbidden actions to fail on the server, not only be hidden in the UI.
41. As any staff member, I want a visible error when something fails so that I do not retry blindly.
42. As any staff member, I want the layout to work on a phone, a tablet, and a desktop so that any device on hand is usable.

## Implementation Decisions

**Stack.** Next.js 16 App Router (server components + server actions),
TypeScript strict, Tailwind CSS 4, Prisma ORM against Prisma Postgres
(provisioned through the Vercel Marketplace). No client state library, no UI
component framework — a small set of Tailwind primitives.

**Domain model.** `Staff`, `Category`, `MenuItem`, `TableResto`, `Order`,
`OrderItem`, `Settings` (single row). Money is an integer number of rupiah
(no decimals, no floats). Timestamps are UTC in the database, rendered in
`Asia/Jakarta`. Enum-like columns use Prisma enums for `StaffRole`,
`OrderStatus`, `OrderSource`, `OrderItemStatus`, `PaymentMethod`.

**Order status machine.** `open → queued → preparing → ready → served → paid`;
`void` reachable from `open`, `queued`, `preparing`, `ready`, `served`; `paid`
and `void` are terminal. `preparing` is set by Dapur on first item tick, `ready`
when all items are ready, `served` by the Kasir. All transitions are validated by
one pure function so illegal transitions are impossible from any surface.

**Totals.** One pure function computes `subtotal`, `service`, `tax`, `total` and
`change` from item snapshots and the settings percentages. Percentages are
integers (0–100 with one decimal allowed as a number), rounding to the nearest
rupiah with `Math.round` applied per component, service first then tax on
`subtotal + service`. Totals are stored on the order at send time and re-stored
at payment time; they are never recomputed from the live menu, because items are
price snapshots.

**Order code.** `{tableCodeOr "TA"}-{3-digit daily sequence}`. Sequence is
computed per day and protected by a unique constraint with retry on collision.

**Auth.** Staff PIN (4–6 digits), hashed with scrypt via `node:crypto` and a
per-user salt. A successful login issues a signed JWT (HS256, `jose`) in an
HttpOnly, SameSite=Lax cookie with an 12-hour expiry. `proxy.ts` guards staff
routes, and every server action and route handler re-checks the session and role
itself — the proxy is a UX redirect, not the enforcement point. Self-order
routes are public and scoped by the table's QR token only.

**Printing.** Two print routes render 80 mm CSS and call `window.print()` from a
tiny client component: `/print/receipt/[code]` (after payment, reprintable by
role Kasir/Pemilik) and `/print/kitchen/[code]` (role Dapur/Kasir/Pemilik).

**Live updates.** Order board, kitchen queue, and customer status poll a route
handler every 5 seconds while visible. SSE or WebSockets are explicitly deferred.

**Seams.** Pure domain logic in `src/lib/` (`pricing`, `order-status`,
`order-code`, `auth`); HTTP contract at `/api/*` for the self-order submit and
the polling endpoints, so the same behavior is testable without a browser.

## Testing Decisions

Test external behavior at the highest seam:

- **`src/lib/pricing.ts`** — totals with zero/partial tax, change calculation,
  rounding; property: `total === subtotal + service + tax` for random carts.
- **`src/lib/order-status.ts`** — every legal edge accepted, every illegal edge
  rejected (paid→open, void→paid, open→served).
- **`src/lib/order-code.ts`** — daily sequence formatting and collision retry.
- Route handler `POST /api/self-order/[qrToken]` — creates a queued order with
  price snapshots, rejects unavailable items and unknown tokens; this is the
  only place a guest can write, so it carries the validation weight.

No browser E2E in the first release; the `/implementation` stage runs the real
build plus a manual smoke script (login → order → send → kitchen → pay → print).
Tests run with `node --test` and TypeScript type stripping, no test framework.

## Out of Scope

- Real QRIS/payment gateway and settlement reconciliation.
- ESC-POS raw printing, print agents, and cash-drawer kick.
- Inventory, recipes, purchasing, payroll, accounting, loyalty, reservations.
- Multi-outlet tenancy, offline mode, KDS hardware, fiscal tax reporting.
- Image upload for menu items (URL field only), i18n, and theming.

## Open Questions

- Service charge: applied before or after PPN — this spec fixes service first,
  PPN on `subtotal + service`; confirm with the owner's accountant.
- Should self-order allow payment at the table (guest pays by QRIS) — deferred
  until a gateway is chosen.
