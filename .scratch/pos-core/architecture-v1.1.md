# Architecture delta — pos-core v1.1

**Date:** 2026-12-13 · **Refines:** `.scratch/pos-core/architecture.md`

## Schema additions

```prisma
enum OrderType     { DINE_IN TAKEAWAY DELIVERY }
enum DiscountType  { NONE PERCENT AMOUNT }
enum Station       { KITCHEN BAR }
enum ServiceRequestType { CALL BILL }
enum ServiceRequestStatus { OPEN DONE }

model MenuOption {
  id         String @id @default(cuid())
  menuItemId String
  name       String
  priceDelta Int    @default(0)
  sortOrder  Int    @default(0)
  @@index([menuItemId, sortOrder])
}

// Order additions
type                    OrderType    @default(DINE_IN)
customerPhone           String?
deliveryAddress         String?
createdByStaffId        String?
paidByStaffId           String?
voidByStaffId           String?
discountType            DiscountType @default(NONE)
discountValue           Int          @default(0)   // percent (0-100) or rupiah
discountAmount          Int          @default(0)
discountReason          String?
payments                Payment[]
@@index([paidAt])
@@index([type, status])

// OrderItem additions
station         Station @default(KITCHEN)
optionName      String?
optionPriceDelta Int    @default(0)

model Payment {
  id        String  @id @default(cuid())
  orderId   String
  method    PaymentMethod
  amount    Int
  staffId   String?
  shiftId   String?
  createdAt DateTime @default(now())
  @@index([orderId])
  @@index([shiftId])
}

model Shift {
  id           String   @id @default(cuid())
  staffId      String
  openingCash  Int
  closingCash  Int?
  expectedCash Int?
  difference   Int?
  openedAt     DateTime @default(now())
  closedAt     DateTime?
  payments     Payment[]
  @@index([staffId, closedAt])
}

model ServiceRequest {
  id        String               @id @default(cuid())
  tableId   String
  type      ServiceRequestType
  status    ServiceRequestStatus @default(OPEN)
  createdAt DateTime             @default(now())
  resolvedAt DateTime?
  @@index([status, createdAt])
}

model AuditLog {
  id        String   @id @default(cuid())
  staffId   String?
  action    String
  entity    String
  entityId  String?
  detail    String?
  createdAt DateTime @default(now())
  @@index([createdAt])
  @@index([action, createdAt])
}

// Category addition
station Station @default(KITCHEN)
```

**Money.** `computeTotals` becomes
`computeTotals(lines, { servicePercent, taxPercent, discountType, discountValue })`
and returns `{ gross, discount, subtotal, service, tax, total }` where `subtotal`
is post-discount. Service and PPN are computed on the discounted subtotal, so the
printed receipt always reconciles: `gross − discount + service + tax = total`.
Amount discounts clamp to `gross`; percent discounts clamp to 0–100.

**Payments.** `remaining = order.total − Σ payments.amount`. A payment is
accepted when `0 < amount ≤ remaining` (the final cash payment may exceed the
remaining and produces change; earlier ones may not). Reaching `remaining = 0`
transitions `SERVED|READY → PAID` in the same transaction and writes
`paidByStaffId`, `paidAt`, `paidAmount = total`, `change`.

**Shift.** `getOpenShift(staffId)`; opening is refused while another shift for
that staff is open. Closing computes
`expectedCash = openingCash + Σ(cash payments) − Σ(cash change)`, stores the
counted value and `difference`.

**Stations.** `OrderItem.station` snapshots `Category.station` at creation.
`GET /api/kitchen?station=BAR` filters; the kitchen page has tabs.

## API delta

| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| GET | `/api/board` | Kasir/Pemilik | Open/active/ready orders + open service requests |
| GET | `/api/kitchen?station=` | Dapur/Kasir/Pemilik | Queue by station |
| POST | `/api/self-order/[qrToken]/requests` | public (token) | Create CALL/BILL request |
| GET | `/api/self-order/[qrToken]/requests` | public (token) | Read today's own requests |

New server actions: `setOrderType`, `moveTable`, `mergeOrders`, `applyDiscount`,
`removeDiscount`, `takePayment`, `openShift`, `closeShift`, `resolveServiceRequest`,
`saveMenuOption`, `deleteMenuOption`.

## Security delta

- Discounts and voids are `OWNER` or `CASHIER` only and always write an audit row
  with the staff id and reason; a discount above 30% requires `OWNER`.
- Partial payments are validated server-side against the remaining balance; the
  client never sends a price or a remaining amount.
- Guest service requests are rate limited to 3 per table per minute (in-memory)
  and are scoped to the table behind the QR token.
- Audit rows are append-only; there is no delete path in the UI.

## Reliability delta

- Payment insert + order transition + audit row run in one `$transaction`.
- `mergeOrders` runs in a transaction: items reparented, target recalculated,
  source voided; the pair is locked by id order to avoid deadlock.
- Shift close is idempotent: closing an already-closed shift returns the stored
  result instead of recomputing.
