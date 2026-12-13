# GLOSSARY

Domain vocabulary for Kasir Resto Pintar. Use these terms in code, specs, tickets,
and UI copy. Do not drift to synonyms listed under "Avoid".

| Term | Definition | Avoid |
| ---- | ---------- | ----- |
| **Pesanan** (Order) | One customer transaction at one table (or takeaway), from first item added to paid/void. Identified by a short `code` such as `A1-014`. | Bill, ticket, transaction |
| **Item pesanan** (Order item) | One line of an order: a menu item snapshot (name + price at order time) plus quantity and note. | Cart line, row |
| **Meja** (Table) | A physical dining table with a `code` (A1, B3) and a unique QR token used for self-order. | Seat, spot |
| **Self-order** | Order placed by the customer from their own phone by scanning the table QR. | Self-service, kiosk |
| **Kasir** | Staff role that builds orders, takes payment, prints receipts. | Cashier (in UI copy use Kasir) |
| **Dapur** | Staff role that works the kitchen queue and marks items ready. | Kitchen, chef (UI copy Dapur) |
| **Pemilik** (Owner) | Staff role that manages menu, tables, and views the daily report. | Admin, manager |
| **Status pesanan** (Order status) | `open` → `queued` → `preparing` → `ready` → `served` → `paid`, or `void` from any non-paid state. | State, phase |
| **Status item** | `queued` → `ready`. Dapur advances it; the order is `ready` when every item is `ready`. | Item state |
| **Kirim ke dapur** (Send to kitchen) | Action that moves an `open` order to `queued`, printing/broadcasting its kitchen ticket. | Fire, submit |
| **Struk** (Receipt) | 80 mm customer receipt printed after payment. | Invoice, bill |
| **Tiket dapur** (Kitchen ticket) | 80 mm ticket listing items and notes for Dapur. | Chit, KOT |
| **QR meja** (Table QR) | Printed QR that opens `/{qrToken}` self-order for one table. | Table link |
| **Total** | `subtotal + service + tax`, integer rupiah. | Grand total, amount due |
| **Subtotal** | Sum of `priceSnapshot × qty` across items. | Net |
| **PPN** | Value-added tax percentage from Settings, applied to `subtotal + service`. | VAT, tax rate |
| **Service** | Service-charge percentage from Settings, applied to `subtotal`. | Service fee |
| **Void** | Cancelling an unpaid order with a reason; keeps the record for the report. | Delete, cancel |
| **Tutup buku** (Daily report) | Per-day totals: orders, revenue by payment method, voids. | End of day, Z-report |
