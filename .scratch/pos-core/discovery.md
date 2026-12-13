# Discovery: pos-core

**Status:** brainstormed 2026-12-13

## Problem

A small restaurant (1 outlet, 5–20 tables) runs orders on paper: waiters write
tickets, a runner carries them to the kitchen, the cashier re-adds the total by
hand, and the receipt is a handwritten note. Three failures follow: orders get
lost between floor and kitchen, guests wait to catch a waiter's attention, and
end-of-day revenue cannot be reconciled because nothing is recorded. Owners of
this size do not want a full ERP — they want the paper replaced tonight, on
hardware they already own (a phone, a cheap thermal printer, a tablet).

## Users

| Actor | Today's workaround | Real need |
| ----- | ------------------ | --------- |
| Kasir | Paper pad, mental arithmetic, calculator, handwritten receipt | Build an order in under a minute, see every active order, take payment, print |
| Dapur | Paper chits on a clip, shouted orders | A screen that shows what to cook, oldest first, and clears when done |
| Pelanggan | Waits to order, asks for the bill | Order from their own phone at the table without installing anything |
| Pemilik | Adds receipts in a notebook at closing | Know today's revenue, what sold, what was voided |

## Solution direction

A single web app, open in the browser on any device, with three staff surfaces
(POS board, kitchen display, owner console) and one public surface (self-order
from a table QR). Data lives in Postgres; printing is browser print to an 80 mm
thermal printer, so no driver or print agent is needed. Orders are the single
source of truth: the kitchen display and the customer status page read the same
order rows.

## Alternatives considered

| Option | Why rejected |
| ------ | ------------ |
| Do nothing / keep paper | The three failures above are the whole reason the project exists; no existing tool in the outlet. |
| Off-the-shelf POS SaaS | Per-outlet subscription and a generic flow that still needs a printer agent; also no self-order without an upsell. Building the narrow flow is cheaper and owns the data. |
| Native mobile app | Two app-store releases and a QR-install step for guests; a responsive web app covers phone + tablet + desktop. |
| Full ERP (inventory, purchasing, payroll, accounting) | Out of scope for the first release; the paper being replaced is only the order sheet and receipt. |
| Real QRIS payment gateway | Needs a merchant account, onboarding, and settlement reconciliation; recording the payment method is enough to replace the paper, gateway is a later feature. |

## Success measures

- A cashier creates and sends a 5-item order in under 60 seconds.
- A self-order reaches the kitchen screen without staff involvement.
- Every paid order produces a printable 80 mm receipt; every sent order produces
  a printable kitchen ticket.
- Closing the day yields a report whose revenue equals the sum of paid orders.
- No order can be paid twice, and no total disagrees with its items.

## Open questions

- Real QRIS gateway (Midtrans/Xendit) — deferred, needs a merchant account.
- Print agent / ESC-POS raw printing — deferred; browser print covers 80 mm.
- Multi-outlet and staff scheduling — deferred.
- Offline mode when the venue Wi-Fi drops — deferred; server is the source of truth.

## Domain notes

New terms recorded in `GLOSSARY.md`: Pesanan, Item pesanan, Meja, Self-order,
Kasir, Dapur, Pemilik, Status pesanan, Status item, Kirim ke dapur, Struk, Tiket
dapur, QR meja, Subtotal, Service, PPN, Void, Tutup buku.
