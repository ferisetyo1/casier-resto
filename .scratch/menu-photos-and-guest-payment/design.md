# Design: menu-photos-and-guest-payment

**Status:** designed 2026-12-14
**Spec:** `.scratch/menu-photos-and-guest-payment/spec.md`
**Builds on:** `.scratch/pos-core/design.md` (principles, tokens, primitives) — this document only records the delta.

## Principles (inherited, restated where it matters)

- **Photo supports the decision, never blocks it.** A missing or slow photo must not change the tap target, the price position, or the layout height of a menu card.
- **Payment is a side door, not a second checkout.** The guest flow stays one screen until the mock checkout; the cashier flow does not change at all.
- **One primary action per screen.** Guest status: either *Bayar online* or *Lanjutkan pembayaran*, never both plus *Minta bill*.
- **State is colour + word**, money is tabular, targets ≥ 44 px — unchanged.

## User flows

### F6 — Pemilik adds a photo (stories 63–65)

```mermaid
flowchart TD
  A[Kelola > Menu & harga] -->|open item row| B[Edit form with photo slot]
  B -->|Pilih foto| C{Browser file picker}
  C -->|wrong type or > 4 MB| D[Inline error, form keeps other fields]
  C -->|ok| E[Uploading… button pending]
  E -->|success| F[Thumbnail replaces placeholder + 'Foto disimpan']
  E -->|failure| G[Error: gagal mengunggah, coba lagi]
  B -->|Hapus foto| H[Placeholder returns, blob deleted]
```

### F7 — Guest pays online (stories 69–74, 80)

```mermaid
flowchart TD
  A[Status pesanan: Siap/Lunas?] -->|Siap antar or Disajikan| B[Card 'Bayar online']
  B -->|QRIS| C[POST payment-intents]
  B -->|Virtual Account| C
  C --> D[Mock checkout /pay/id]
  D -->|Simulasikan pembayaran| E[Settle API]
  E --> F[Order PAID, status page shows Lunas]
  E -->|tagihan berubah / sudah dibayar| G[Error + status refresh]
  D -->|Batalkan| H[Intent CANCELLED, back to status]
  D -->|15 min elapsed| I[EXPIRED, 'Buat pembayaran baru']
  B -->|already PENDING| J[Lanjutkan pembayaran / Batalkan]
```

### F8 — Kasir sees an online-paid order (stories 75–77, 79)

```mermaid
flowchart TD
  A[Board /pos] --> B[Order already PAID]
  B --> C[Card shows Online QRIS/VA + amount]
  C --> D[No pay form, 'Tandai disajikan' if still READY]
  C --> E[Struk: Online QRIS]
```

## Page inventory (delta)

| Route | Change | States to design |
| --- | --- | --- |
| `/admin/menu` | photo slot per item (upload, replace, remove) | empty, uploading, saved, error (type/size), oversized |
| `/pos/new` | menu cards gain thumbnail | with photo, without photo, photo fails to load |
| `/[qrToken]` | menu cards gain thumbnail | with photo, without photo |
| `/[qrToken]/status/[id]` | new **Bayar online** card | no payment needed, payable, pending, expired, cancelled, paid |
| `/pay/[intentId]` | new mock checkout page | QRIS pending, VA pending, paid, expired, cancelled, not found |
| `/pos/order/[id]` | paid-online banner; pay form hidden when settled | online-paid, partially paid, unchanged cash/QRIS |
| `/print/receipt/[id]` | payment line `Online (QRIS)` / `Online (VA)` | — |
| `/admin/report` | separate **Online** row | — |

## Wireframes

### Menu card with photo — guest (`/[qrToken]`), 358 px

```
┌──────────────────────────────┐
│ ┌──────┐ Nasi Goreng Kampung │  thumbnail 96 px, self-stretch
│ │ foto │ Telur, ayam, kerupuk │  nama 14 semibold, deskripsi 11 muted
│ │ 96px │ Rp 27.000            │  harga 14 semibold, tabular
│ └──────┘ [ Tambah ]           │  pill outline 30 px
└──────────────────────────────┘
```

Satu bentuk untuk semua lebar layar: baris ringkas dengan thumbnail di kiri, jadi sembilan menu muat
tanpa scroll panjang. Di ponsel kartu 358 px dengan thumbnail 96 px; di ≥ 1024 px daftar jadi dua
kolom kartu 492 px dengan thumbnail 144 px (`sm:`/`lg:` hanya mengubah ukuran). Tanpa foto, thumbnail
diganti kotak `bg-paper` bergambar alat makan, jadi tinggi kartu tetap.

Draf awal memakai foto 4:3 selebar kartu; diganti karena di 390 px satu kartu setinggi 370 px (hanya
dua hidangan terlihat) dan di desktop satu kolom 672 px menyisakan banyak ruang kosong.

### Photo slot — `/admin/menu` item edit

```
┌ Edit: Nasi Goreng Kampung ─────────────────┐
│ [ 96×96 thumb ]  Pilih foto · Hapus foto   │
│                  JPG/PNG/WebP, maks 4 MB   │
│                  (error text under slot)    │
└────────────────────────────────────────────┘
```

### Guest status — **Bayar online** card (`/[qrToken]/status/[id]`)

```
┌ Bayar online ──────────────────────────────┐
│ Sisa tagihan Rp 45.455                     │
│ [ QRIS ]  [ Virtual Account ]              │
│ Bayar dari ponsel, tanpa antre di kasir.   │
└────────────────────────────────────────────┘

pending:
┌ Menunggu pembayaran ───────────────────────┐
│ QRIS · Rp 45.455 · berakhir dalam 12:41    │
│ [ Lanjutkan pembayaran ]  [ Batalkan ]     │
└────────────────────────────────────────────┘

expired:
┌ Pembayaran kedaluwarsa ────────────────────┐
│ Sesi sebelumnya habis. Buat sesi baru atau │
│ bayar di kasir.                            │
│ [ Buat pembayaran baru ]                   │
└────────────────────────────────────────────┘
```

### Mock checkout — `/pay/[intentId]`, 360 px

```
┌ Kasir Resto · Pembayaran ──────────────────┐
│ A1-013 · QRIS                              │
│ Rp 45.455                                  │
│ ┌────────────┐  Pindai dengan aplikasi     │
│ │  QR 200px  │  pembayaran apa pun.        │
│ └────────────┘                             │
│ Berlaku 14:58                              │
│ ── mode simulasi ─────────────────────────  │
│ [ Simulasikan pembayaran berhasil ]        │
│ [ Batalkan ]                               │
└────────────────────────────────────────────┘
```

VA variant swaps the QR block for a monospace account number + copy button and a
provider label (`MOCK BANK · 8808 1234 5678 9012`). The "mode simulasi" strip is
always visible so nobody mistakes it for a live gateway.

### Receipt line

```
Tunai            Rp 50.000
Kembali          Rp  9.091
```
becomes, for online:
```
Online (QRIS)    Rp 45.455
```

## Design system delta

No new tokens. Reuse: `Card`, `StatusPill`, `Money`, `EmptyState`, `SubmitButton`,
`ActionForm`. New primitives confined to one file (`src/components/menu-photo.tsx`)
for the photo box so guest and staff cards cannot drift:

| Element | Spec |
| --- | --- |
| Photo box | `w-24 shrink-0 self-stretch object-cover sm:w-36` di dalam baris flex, `loading="lazy"`, `decoding="async"`, `alt` kosong (nama ada di sebelahnya); placeholder = kotak yang sama dengan `bg-paper` + glyph alat makan |
| Placeholder | utensils glyph 24 px, `text-muted/60`, centred, same box |
| Photo upload slot | 96 px thumb, secondary button `Pilih foto`, ghost `Hapus foto`, hint text `text-xs text-muted` |
| Method buttons (guest) | 2-up grid, 48 px tall, `aria-pressed`, brand border when selected (matches cashier pay form) |
| Countdown | `Money`-ish tabular text, `text-sm`, turns `text-warn` under 2 minutes, `role="timer"` + `aria-live="off"` |
| Mock banner | `bg-warn-soft text-warn border-warn/40 text-xs`, always visible |

Typography, spacing, radius, touch targets: unchanged from `pos-core` design.

## Accessibility requirements (delta)

- Photo `<img>` uses `alt=""` because the item name is the adjacent text; upload control is a real `<button>` with a visible label, not a styled div.
- Upload errors are announced in the existing `role="alert"` region and referenced by `aria-describedby` on the slot.
- Mock checkout: one `<h1>`, amount announced once, countdown is not live-region spam; **Simulasikan pembayaran** is the first focusable action after the amount.
- Guest method buttons are a radiogroup-like pair (`aria-pressed`), keyboard reachable, 48 px targets.
- Paid state is announced: status page updates `role="status"` with "Pesanan sudah lunas".
- Contrast: method button borders and the mock banner ≥ 3:1 against their surfaces; error text uses `text-danger` on `bg-surface` (≥ 4.5:1).

## Design file

Authored and kept in FigCraft for this increment (the ADR 0004 deferral applied to the greenfield release only). Since v1.1.0 the `.figcraft` file is the design source; the `.fig` export is an archive and the Figma import is paused by request.

Figma (last archived snapshot): <https://www.figma.com/design/wvaBWYJTqWy8P8M7kgvqF4> — *Kasir Resto — Design*
Source: `design/kasir-resto-design.figcraft`, `design/kasir-resto-flyer.fig`

Frames: menu card with photo, menu card without photo, guest menu desktop (2 columns), admin photo slot, guest pay card (idle / pending / expired), mock checkout (QRIS + VA), receipt payment line.

## Open questions

- Brand hue for the mock "simulasi" strip stays `warn` — no green, to avoid implying real success before settlement.
- Whether the guest sees a photo on the status page item list — not in this increment (keep the list text-only, faster on 3G).
