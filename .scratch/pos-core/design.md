# Design: pos-core

**Status:** designed 2026-12-13
**Spec:** `.scratch/pos-core/spec.md`

## Principles

- **Thumb-first.** Every staff surface is usable one-handed on a phone at
  360 px; the tablet layout is the same layout with more columns, never a
  separate flow.
- **Status is colour + word.** Status is never encoded by colour alone.
- **Money is monospace.** Every amount uses tabular numerals so columns line up.
- **Two taps to act.** Open an order → the primary action is visible without
  scrolling on a 360×640 viewport.

## User flows

### F1 — Kasir takes and sends an order (stories 4–10)

```mermaid
flowchart TD
  A[Board /pos] -->|New order| B[Pick table or Takeaway]
  B --> C[Menu picker]
  C -->|tap item| D[Cart with qty + note]
  D -->|edit| C
  D -->|Send to kitchen| E{Items valid?}
  E -->|no: empty cart| D2[Error: add at least one item]
  E -->|yes| F[Order queued]
  F --> G[Kitchen ticket preview + print]
  G --> A
  D -->|abandon| H[Order stays open]
```

### F2 — Payment and receipt (stories 12–17)

```mermaid
flowchart TD
  A[Order served] --> B[Pay]
  B --> C{Method}
  C -->|Cash| D[Tendered input, change shown]
  C -->|QRIS| E[Confirm amount]
  D --> F{Tendered >= total?}
  F -->|no| D2[Error: cash less than total]
  F -->|yes| G[Mark paid]
  E --> G
  G --> H[Receipt 80mm]
  H --> I[Print / Done]
  G -->|already paid| X[Error: order already paid]
```

### F3 — Dapur works the queue (stories 18–23)

```mermaid
flowchart TD
  A[Kitchen screen] --> B[Queued orders, oldest first]
  B -->|tick item| C[Item ready]
  C --> D{All items ready?}
  D -->|no| B
  D -->|yes| E[Order ready → Kasir board]
  E -->|new order arrives| B
  B -->|print ticket| F[Kitchen ticket]
```

### F4 — Guest self-orders (stories 24–30)

```mermaid
flowchart TD
  A[Scan table QR /:qrToken] --> B{Token valid?}
  B -->|no| E[Invalid QR screen: call a waiter]
  B -->|yes| C[Menu + cart]
  C -->|Submit| D{Items available?}
  D -->|no| D2[Error: item just sold out]
  D -->|yes| F[Order queued, code shown]
  F --> G[Status page, polls 5s]
  G --> H[queued → preparing → ready → served]
```

### F5 — Owner edits the menu (stories 31–38)

```mermaid
flowchart TD
  A[Owner console] --> B{Section}
  B -->|Menu| C[List categories and items]
  C -->|edit price / availability| D[Save]
  B -->|Tables| E[List tables] -->|regenerate QR| F[New token, old QR dead]
  B -->|Staff| G[Create / deactivate]
  B -->|Settings| H[Name, address, service %, PPN %]
  B -->|Report| I[Today: orders, revenue by method, voids, top items]
```

## Page inventory

| Route | Purpose | Actor(s) | Key stories | States |
| ----- | ------- | -------- | ----------- | ------ |
| `/login` | PIN login | all staff | 1 | default, wrong PIN, locked-out message |
| `/pos` | Active order board | Kasir | 3 | loading, empty, has orders, poll error |
| `/pos/new` | Pick table / takeaway | Kasir | 4, 5 | default, no tables configured |
| `/pos/order/[id]` | Cart editor / order detail | Kasir | 6–11, 16 | open, queued, paid (read-only), void (read-only) |
| `/pos/order/[id]/pay` | Payment | Kasir | 12, 13 | cash, qris, insufficient cash, already paid |
| `/kitchen` | Kitchen queue | Dapur | 18–21, 23 | loading, empty, queued, preparing, poll error |
| `/admin` | Owner console shell | Pemilik | 31–39 | — |
| `/admin/menu` | Category + item CRUD | Pemilik | 31, 32 | empty, list, inline edit error |
| `/admin/tables` | Table CRUD + QR | Pemilik | 33 | empty, list, QR regenerated |
| `/admin/staff` | Staff CRUD | Pemilik | 35, 36 | empty, list |
| `/admin/settings` | Restaurant settings | Pemilik | 34 | default, saved |
| `/admin/report` | Daily report | Pemilik | 37, 38 | no sales, sales |
| `/[qrToken]` | Guest menu + cart | Pelanggan | 24–28 | valid, invalid token, sold-out, submitted |
| `/[qrToken]/status/[code]` | Guest order status | Pelanggan | 29 | queued, preparing, ready, served, not found |
| `/print/receipt/[code]` | 80 mm receipt | Kasir, Pemilik | 14, 15 | printable, not found |
| `/print/kitchen/[code]` | 80 mm kitchen ticket | Dapur, Kasir | 22 | printable, not found |
| `POST /api/self-order/[qrToken]` | Guest order submit | Pelanggan | 27, 28 | 201, 400 invalid, 409 sold out |
| `GET /api/orders/feed` | Poll staff board/kitchen | staff | 23, 42 | 200, 401 |
| `GET /api/self-order/[qrToken]/[code]` | Poll guest status | Pelanggan | 29 | 200, 404 |

Permission-gated: everything under `/pos`, `/kitchen`, `/admin`, `/print`.
`/pos` requires Kasir or Pemilik; `/kitchen` requires Dapur or Pemilik;
`/admin` requires Pemilik. Public: `/login`, `/[qrToken]`,
`/[qrToken]/status/*`, the two `/api/self-order` routes.

## Wireframes

### `/pos` — board (phone 360px)

```
┌─────────────────────────────────┐
│ Kasir Resto    A1  [Keluar]     │
│ [Baru]  [Dapur: 3]              │
├─────────────────────────────────┤
│ OPEN (1)                        │
│ ┌─────────────────────────────┐ │
│ │ A2 · 2 items        Rp 84.000│ │
│ │ 2 item belum dikirim         │ │
│ └─────────────────────────────┘ │
│ QUEUED (2)              oldest↑ │
│ ┌─────────────────────────────┐ │
│ │ A1-014 · 3 items    Rp 121.000│
│ │ ● Menunggu dapur   12:04     │ │
│ └─────────────────────────────┘ │
│ READY (1)                       │
│ ┌─────────────────────────────┐ │
│ │ B3-009 · 4 items  [Antar]   │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

Tablet: three columns OPEN | QUEUED/PREPARING | READY, each a scroll column.

### `/pos/order/[id]` — cart

```
┌─────────────────────────────────┐
│ ← A1 · #A1-014       [Void]     │
├─────────────────────────────────┤
│ Nasi Goreng           2  42.000 │
│  ↳ tanpa bawang       [–][+]    │
│ Es Teh Manis          1  10.000 │
├─────────────────────────────────┤
│ + Tambah item                   │
├─────────────────────────────────┤
│ Subtotal                52.000  │
│ Service 5%               2.600  │
│ PPN 11%                  6.006  │
│ Total                   60.606  │
├─────────────────────────────────┤
│ [ Kirim ke dapur ]              │
└─────────────────────────────────┘
```

### `/kitchen`

```
┌─────────────────────────────────┐
│ Dapur          3 antrean   12:04│
├─────────────────────────────────┤
│ #A1-014 · A1 · 6 mnt            │
│ ┌─────────────────────────────┐ │
│ │ ☐ 2× Nasi Goreng            │ │
│ │   TANPA BAWANG              │ │
│ │ ☑ 1× Es Teh Manis           │ │
│ └─────────────────────────────┘ │
│ [ Cetak tiket ]                 │
└─────────────────────────────────┘
```

Tick hits are 44 px tall rows; notes render 16 px semibold uppercase.

### `/[qrToken]` — guest

```
┌─────────────────────────────────┐
│ Meja A1 · Kasir Resto           │
│ Makanan │ Minuman │ Camilan      │
├─────────────────────────────────┤
│ Nasi Goreng          Rp 21.000  │
│ [+ Tambah]                      │
│ …                               │
├─────────────────────────────────┤
│ 2 item · Rp 52.000  [Lihat]     │  sticky
└─────────────────────────────────┘
```

Cart is a bottom sheet with qty steppers, a note field, optional name, and one
primary `Kirim pesanan` button.

### `/print/receipt/[code]` — 80 mm

```
       KASIR RESTO
     Jl. Contoh No. 1
   ---------------------------
   #A1-014   A1   12-12 12:04
   ---------------------------
   2x Nasi Goreng       42.000
   1x Es Teh Manis      10.000
   ---------------------------
   Subtotal             52.000
   Service 5%            2.600
   PPN 11%               6.006
   TOTAL                60.606
   Tunai                70.000
   Kembali               9.394
   ---------------------------
   Terima kasih
```

## Design system

No external component library. Tokens live in `src/app/globals.css` as Tailwind
4 `@theme` variables:

| Token | Value | Use |
| ----- | ----- | --- |
| `--color-ink` | `oklch(0.22 0.01 260)` | body text, headers |
| `--color-muted` | `oklch(0.52 0.02 260)` | secondary text |
| `--color-paper` | `oklch(0.985 0.004 90)` | app background |
| `--color-surface` | `oklch(1 0 0)` | cards, sheets |
| `--color-line` | `oklch(0.9 0.005 90)` | borders, dividers |
| `--color-brand` | `oklch(0.62 0.17 45)` | primary buttons, active tab |
| `--color-brand-ink` | `oklch(0.99 0 0)` | text on brand |
| `--color-ok` | `oklch(0.55 0.13 150)` | ready, paid |
| `--color-warn` | `oklch(0.7 0.15 75)` | queued, preparing |
| `--color-danger` | `oklch(0.55 0.2 25)` | void, errors |

Primitives (one file, `src/components/ui.tsx`): `Button` (primary/secondary/
ghost/danger, `size` sm/md/lg), `Card`, `StatusPill`, `Money`, `Field`,
`EmptyState`, `Sheet`, `Stat`. Reuse these; do not restyle per page.

Type: system UI stack, 16 px base, `font-variant-numeric: tabular-nums` on money.
Spacing: 4 px scale, page gutters 16 px phone / 24 px tablet. Radius: 12 px
cards, 8 px inputs. Touch targets ≥ 44 px.

## Accessibility requirements

- One `<h1>` per page; sections use `<h2>`; landmarks (`header`, `main`, `nav`).
- All status pills include their word, not only colour; contrast ≥ 4.5:1 for
  text and ≥ 3:1 for the pill background against the card.
- Every input has a `<label>`; errors are tied with `aria-describedby` and
  announced in a `role="alert"` region.
- Full keyboard path: login → board → order → pay; visible `:focus-visible`
  ring at ≥ 3:1 contrast; no keyboard trap in the sheet (Escape closes, focus
  returns to the trigger).
- Qty steppers are buttons with `aria-label` ("Tambah Nasi Goreng"), not divs.
- Kitchen tick rows are `<button>` with `aria-pressed`.
- Guest page works at 200% zoom and in landscape at 360 px height.
- Print routes set `@page { size: 80mm auto; margin: 3mm }` and hide app chrome.

## Design file

Wireframes above are the implemented reference for this release. Design-tool
authoring (FigCraft → `.fig` → Figma) is deferred to the next design change
because this release is greenfield and the wireframes plus tokens are the
contract; see `docs/adr/0003-design-tooling-deferred.md`.

## Open questions

- Branding (logo, exact brand hue) — owner decision, token slot reserved.
- Guest language (Indonesian only) — assumed Indonesian.
