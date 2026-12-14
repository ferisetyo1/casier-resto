# Spec: menu-photos-and-guest-payment (v1.1.0)

**Status:** ready-for-agent · 2026-12-14
**Source:** `.scratch/menu-photos-and-guest-payment/discovery.md`, existing `pos-core` spec v1 + addendum v1.1.
**Baseline:** production v1.0.0 (`02a42a0`).

## Why this exists

v1.0.0 lets guests order from a table but not see what they are ordering (no photos) and not finish the transaction (must wait for a cashier). Both gaps push work back onto staff and make the QR flow feel half-done. This spec closes them without adding a real payment provider, refunds, or multi-outlet scope.

## User stories (63–80)

**Foto menu**

63. As a Pemilik, I want to upload one photo per menu item from my device so that guests see what they are ordering.
64. As a Pemilik, I want to replace or remove an item photo so that the menu stays accurate when a dish changes.
65. As a Pemilik, I want an upload rejected with a clear message when the file is the wrong type or too large so that I can retry without guessing.
66. As a Pelanggan, I want to see a photo on each menu card so that I can recognise dishes I do not know.
67. As a Kasir, I want to see the same photo on the menu picker so that I can match a guest's description to an item.
68. As a Pelanggan, I want items without a photo to look deliberate (neutral placeholder), not broken.

**Pembayaran tamu**

69. As a Pelanggan, I want a **Bayar online** button on my order status page so that I do not have to call a waiter.
70. As a Pelanggan, I want to choose QRIS or Virtual Account so that I can pay with what I have.
71. As a Pelanggan, I want a payment page showing the QR / VA number, the exact amount, and how long it is valid so that I know what to pay.
72. As a Pelanggan, I want my order to become **Lunas** on its own once payment succeeds so that I can leave.
73. As a Pelanggan, I want to cancel the online payment and still pay at the cashier so that a failure is not a dead end.
74. As a Pelanggan, I want to be told when a payment session expired and be able to create a new one.
75. As a Kasir, I want an order paid online to disappear from my collection list and show method **Online** so that I never double-charge it.
76. As a Kasir, I want the receipt to say `Online (QRIS)` or `Online (VA)` so that the paper matches the money.
77. As a Pemilik, I want online payments kept out of cash reconciliation and shown separately in the daily report so that the drawer count stays truthful.
78. As a Pemilik, I want an audit entry for every online payment attempt that succeeded so that money movement is traceable.
79. As a Kasir, I want to close out an order that was paid online exactly like a cash sale (serve → receipt) so that service does not branch.
80. As a Pelanggan, I want the online payment option to appear only when something is still owed so that a fully paid or void order offers no button.

## Implementation decisions

### Photos

- `MenuItem.imageUrl String?` holds the public Blob URL; `null` means "no photo".
- Only `PEMILIK` may upload/replace/remove (matches existing menu admin permissions).
- Upload path: Server Action `saveMenuItemPhotoAction(formData)` → `src/lib/menu-images.ts`.
- Accepted: `image/jpeg`, `image/png`, `image/webp`; max **4 MB**; file type is checked from the declared MIME **and** the magic bytes, not the filename.
- Stored as `menu/<menuItemId>-<8 random chars>.<ext>` in a public Blob store; the previous blob is deleted after the new URL is persisted (delete failures are logged, not fatal).
- On remove: `imageUrl = null`, blob deleted.
- `.next.config.ts` is **not** extended with `images.remotePatterns`; photos render as plain `<img>` with fixed aspect boxes (`aspect-[4/3]`, `object-cover`) so a photo failure cannot affect layout. Documented as a deliberate ceiling: switch to `next/image` when bandwidth matters.
- Every menu read (`getMenu`, guest menu, POS picker) selects `imageUrl`; cards render placeholder (utensils glyph on `bg-paper`) when null.

### Payment

- New enum value `PaymentMethod.ONLINE` (existing `CASH`, `QRIS` stay for counter payments). `Payment.method = ONLINE` for online settlement; `PaymentIntent.method` records `QRIS` or `VA`.
- New model `PaymentIntent`:

  | field | type | notes |
  | --- | --- | --- |
  | `id` | `String @id @default(cuid())` | also the URL segment of the mock page |
  | `orderId` | `String` | relation to `Order`, `onDelete: Cascade` |
  | `method` | `PaymentMethod` | `QRIS` or `VA` |
  | `amount` | `Int` | server-derived remaining amount, never from the client |
  | `status` | `PaymentIntentStatus` | `PENDING \| PAID \| EXPIRED \| CANCELLED` |
  | `provider` | `String` | `"mock"` today; `midtrans`/`xendit` later |
  | `providerRef` | `String?` | gateway reference (mock: `MOCK-<id8>`) |
  | `payload` | `String?` | gateway display payload as JSON (QR string / VA number) |
  | `expiresAt` | `DateTime` | created + 15 minutes |
  | `paidAt` | `DateTime?` | set on settlement |
  | `createdAt` | `DateTime` | |

  `@@index([orderId, status])`, `@@index([expiresAt])`.
- `Payment.intentId String? @unique` links the settled payment row to its intent (one payment per intent).
- Gateway interface in `src/lib/payments/gateway.ts`:

  ```ts
  type PaymentMethodOnline = "QRIS" | "VA";
  type IntentDraft = { providerRef: string; payload: string; expiresAt: Date };
  interface PaymentGateway {
    createIntent(input: { orderCode: string; amount: number; method: PaymentMethodOnline }): Promise<IntentDraft>;
    verifySettlement(input: { providerRef: string; intentId: string }): Promise<boolean>;
  }
  ```

  `mockGateway` implements it; `getGateway()` returns it. No gateway SDK, no merchant account, no network call.
- Routes:
  - `POST /api/self-order/[qrToken]/payment-intents` body `{ orderId, method }` → validates the order belongs to that table, is `READY`/`SERVED`, has remaining > 0; creates one `PENDING` intent (an existing live `PENDING` intent for the same order+method is reused); returns `{ intentId, amount, method, expiresAt }`.
  - `GET /pay/[intentId]` — mock hosted checkout page (guest-facing, no staff session): amount, method, QR (reuses the `qrcode` dependency) or VA number, countdown, **Simulasikan pembayaran** and **Batalkan**.
  - `POST /api/payments/mock/[intentId]/settle` — the mock "provider callback": marks `PAID`, writes the `Payment` row, updates the order to `PAID` with `paymentMethod = ONLINE`, `paidAmount`, `change = 0`, `paidAt`, and an audit entry. Idempotent (second call returns 200 with the same state).
  - `POST /api/payments/mock/[intentId]/cancel` — `PENDING → CANCELLED`.
- Settlement rules (server-side, all inside one transaction with the order row locked):
  - Only `PENDING` intents can settle; `EXPIRED`/`CANCELLED` are refused; expired-by-time intents are marked `EXPIRED` lazily on read.
  - Amount is recomputed from the live order; if the remaining amount differs from `intent.amount` the intent is refused with "tagihan berubah".
  - No open shift required (online money never touches the drawer). `shiftId` on the created `Payment` is `null`.
  - Order must still be payable (`READY`/`SERVED`); a cashier payment that lands first wins and the intent settles to `CANCELLED`.
- Cashier UI: the pay card is hidden when `remaining <= 0`; the order header shows `Online (QRIS)` / `Online (VA)`; the "Tutup pesanan" path for zero totals is unchanged.
- Guest UI: status page shows a **Bayar online** card with method buttons when `remaining > 0` and status is `READY`/`SERVED`; while a `PENDING` intent exists it shows **Lanjutkan pembayaran** plus **Batalkan**.
- Report: `byMethod` groups `CASH`, `QRIS` (counter), `ONLINE`; shift `expectedCash`/`cashIn` keep counting only `CASH`; the report shows an "Online" line separate from "Kas masuk".
- Receipt: `Online (QRIS)` / `Online (VA)` in the payment block; no signature line change.

### Cross-cutting

- All new server code reuses `apiSession`/token scoping and `logAudit`; guest endpoints never accept an amount, price, or status from the client.
- Time formatting stays `Asia/Jakarta`; intent TTL is absolute (server clock).
- No new dependency except `@vercel/blob`.

## Testing decisions

- Unit (`src/lib/payments/intent.test.ts`): intent state machine (`PENDING→PAID`, `PENDING→CANCELLED`, `PENDING→EXPIRED`, no transitions out of terminal states), `expiresAt` computation, amount-drift rejection, and `isPayableOnline(status)`.
- Unit (`src/lib/menu-images.test.ts`): MIME allowlist, magic-byte sniffing for jpeg/png/webp, 4 MB cap, path/filename generation, blob-URL validation for rendering.
- Integration (`prisma/flow-check.ts` extension): guest order → create QRIS intent → settle → order `PAID`, `paymentMethod ONLINE`, exactly one `Payment` row with `method ONLINE` and `change 0`, `cashIn` unchanged; second settle is a no-op; cancel path leaves the order payable at the counter; a cashier payment after an expired intent still works.
- Manual/deployed smoke: upload a photo as Pemilik (happy path + oversized file + wrong type), verify it on guest menu and POS picker, remove it; guest pays via QRIS mock and via VA mock; cashier cannot bill the paid order; receipt shows `Online`; shift close and daily report exclude online from cash.

## Out of scope

- Real gateway integration (Midtrans/Xendit), refunds, partial online payment, saved cards.
- Pay links for takeaway/delivery, payment receipts sent by email/WhatsApp.
- Multiple photos, galleries, image cropping/resizing, CDN transformation.
- Auto-void of unpaid orders when an intent expires; the order simply stays payable.
- Webhook signature verification for a real provider (the mock path is replaced wholesale, see ADR 0007).
