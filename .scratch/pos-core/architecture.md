# Architecture: pos-core

**Status:** designed 2026-12-13
**Spec:** `.scratch/pos-core/spec.md` · **Design:** `.scratch/pos-core/design.md`

## Module map

Each module has a small entry-point file; nothing reaches past it.

| Module | Entry point | Responsibility | Depends on |
| ------ | ----------- | -------------- | ---------- |
| `db` | `src/lib/db.ts` | One Prisma client singleton per process | Prisma Postgres |
| `session` | `src/lib/session.ts` | Sign/verify JWT, read session from cookie, `requireRole()` guard used by pages, actions, and handlers | `jose`, `cookies()` |
| `pricing` | `src/lib/pricing.ts` | Pure totals: subtotal, service, tax, total, change | — |
| `order-status` | `src/lib/order-status.ts` | Pure order/item status machine + guards (`canPay`, `isTerminal`) | — |
| `order-code` | `src/lib/order-code.ts` | Pure daily code formatting + retry helper | — |
| `orders` | `src/lib/orders.ts` | Server-side order use cases: `createOrder`, `addItems`, `sendToKitchen`, `tickItem`, `markServed`, `payOrder`, `voidOrder`, `getBoard` | `db`, `pricing`, `order-status`, `order-code` |
| `menu` | `src/lib/menu.ts` | Menu reads for POS + guest (available only), owner CRUD | `db` |
| `settings` | `src/lib/settings.ts` | Single-row settings read/update with defaults | `db` |
| `report` | `src/lib/report.ts` | Daily aggregates (revenue by method, voids, top items) | `db` |
| `actions` | `src/app/actions/*.ts` | `"use server"` thin wrappers: auth → role → parse input → call a use case → `revalidatePath` | module above |

Server actions are the only staff write path. The guest write path is
`POST /api/self-order/[qrToken]`, which calls the same `orders.createOrder`
use case with `source=self` and a table resolved from the token.

`src/proxy.ts` redirects unauthenticated staff routes to `/login` (UX only).

## Data design

Prisma schema, Postgres. Money: `Int` rupiah. Time: `DateTime` UTC.

```prisma
enum StaffRole     { OWNER CASHIER KITCHEN }
enum OrderStatus   { OPEN QUEUED PREPARING READY SERVED PAID VOID }
enum OrderSource   { CASHIER SELF }
enum OrderItemStatus { QUEUED READY }
enum PaymentMethod { CASH QRIS }

model Staff {
  id           String   @id @default(cuid())
  name         String
  pinHash      String
  pinSalt      String
  role         StaffRole
  active       Boolean  @default(true)
  createdAt    DateTime @default(now())
}

model Category {
  id        String     @id @default(cuid())
  name      String
  sortOrder Int        @default(0)
  items     MenuItem[]
}

model MenuItem {
  id          String   @id @default(cuid())
  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  name        String
  price       Int
  description String?
  available   Boolean  @default(true)
  sortOrder   Int      @default(0)
  @@index([categoryId, sortOrder])
}

model TableResto {
  id      String  @id @default(cuid())
  code    String  @unique
  seats   Int     @default(4)
  qrToken String  @unique
  orders  Order[]
}

model Order {
  id            String        @id @default(cuid())
  code          String        @unique
  tableId       String?
  table         TableResto?   @relation(fields: [tableId], references: [id])
  source        OrderSource   @default(CASHIER)
  status        OrderStatus   @default(OPEN)
  customerName  String?
  note          String?
  subtotal      Int           @default(0)
  service       Int           @default(0)
  tax           Int           @default(0)
  total         Int           @default(0)
  paymentMethod PaymentMethod?
  paidAmount    Int?
  change        Int?
  voidReason    String?
  paidAt        DateTime?
  sentAt        DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  items         OrderItem[]
  @@index([status, createdAt])
  @@index([paidAt])
}

model OrderItem {
  id           String          @id @default(cuid())
  orderId      String
  order        Order           @relation(fields: [orderId], references: [id], onDelete: Cascade)
  menuItemId   String?
  nameSnapshot String
  priceSnapshot Int
  qty          Int
  note         String?
  status       OrderItemStatus @default(QUEUED)
  @@index([orderId])
}

model Settings {
  id             Int    @id @default(1)
  restaurantName String @default("Kasir Resto")
  address        String @default("")
  phone          String @default("")
  servicePercent Float  @default(0)
  taxPercent     Float  @default(0)
}
```

`MenuItemId` is nullable on `OrderItem` and not a foreign key with cascade — a
deleted menu item must never delete history. Snapshots carry the truth.

**Migration strategy:** greenfield, `prisma db push` for the first release, no
expand–contract needed. Destructive changes later need an ADR.

## API contracts

| Method | Path | Auth | Request | Response | Errors |
| ------ | ---- | ---- | ------- | -------- | ------ |
| POST | `/api/self-order/[qrToken]` | public (token scope) | `{ name?, note?, items: [{ menuItemId, qty, note? }] }` | `201 { code, total }` | `400` invalid body/qty/note too long, `404` unknown token, `409` item unavailable |
| GET | `/api/self-order/[qrToken]/[code]` | public (token scope) | — | `200 { code, status, items:[{name,qty,status}], total }` | `404` token/code mismatch |
| GET | `/api/board` | Kasir/Pemilik | — | `200 { open:[], queued:[], ready:[] }` each order `{id,code,table,status,total,items,createdAt}` | `401` |
| GET | `/api/kitchen` | Dapur/Kasir/Pemilik | — | `200 { orders:[...] }` | `401` |

Server actions (typed, not REST): `login`, `logout`, `createOrder`,
`addItems`, `sendToKitchen`, `markServed`, `payOrder`, `voidOrder`, `tickItem`,
`createCategory`, `saveMenuItem`, `toggleMenuItem`, `createTable`,
`regenerateTableToken`, `saveStaff`, `deactivateStaff`, `saveSettings`. Each
action starts with `requireRole(...)`; an action without a guard is a defect.

## Security boundaries

- **Trust boundary 1 — unauthenticated internet:** `/login` (PIN attempt, rate
  limited per IP+name in memory with a 5/min budget and a generic failure
  message), `/[qrToken]`, guest API. Guest writes are limited to one order per
  request, item qty 1–50, note ≤ 200 chars, and only menu items that are
  `available`. The QR token is the only authorization — it is 22 chars of
  `crypto.randomBytes` base64url, so unguessable; regeneration invalidates it.
- **Trust boundary 2 — staff session:** signed JWT, HttpOnly, SameSite=Lax,
  `Secure` in production, 12 h. `requireRole` reads the role from the token and
  **re-reads the staff row** to honour deactivation immediately.
- Server actions are public POST endpoints: every one validates its own session
  and role; the proxy is not trusted.
- PINs hashed with `scrypt` (N=16384) + 16-byte salt, compared with
  `timingSafeEqual`. PIN never logged, never echoed.
- Payment is idempotent through a conditional update (`where: { id, status: {
  notIn: [PAID, VOID] } }`); a second payment attempt updates 0 rows and returns
  `409 already paid`.
- Void requires `reason` (≥ 3 chars), keeps the order and items for the report.
- Input validation at every entry: ids are `cuid`/`crypto` shaped, quantities
  and prices are integers, strings trimmed and length-capped. Money is computed
  server-side from db prices, never accepted from the client.
- Secrets: `DATABASE_URL`, `AUTH_SECRET` from Vercel env; `.env*` gitignored.

## Reliability notes

- **Transaction boundaries:** `createOrder` and `addItems` write order + items +
  totals in one `prisma.$transaction`; `payOrder` is a single conditional update
  plus a read.
- **Order code races:** unique `Order.code`; on `P2002` retry sequence up to 5
  times, then surface a user-visible error (never a silent duplicate).
- **Polling:** client polls every 5 s only while `document.visibilityState ===
  "visible"`; a failed poll shows a discreet "koneksi terputus" badge and retries.
- **Timeouts:** none custom; Vercel default 300 s. DB uses Prisma's pooler URL.
- **Serverless Prisma:** client singleton on `globalThis` to survive module
  reloads in dev and reuse the pool in Fluid Compute.
- **Printing:** print routes are plain server components; `window.print()` is
  triggered by a user gesture after `document.fonts.ready`.

## Prefactoring opportunities

Greenfield: no prefactoring. The only mechanical prep is the UI primitives file
and the Tailwind token block, which ticket 01 creates before any page.

## ADRs

- `docs/adr/0001-prisma-postgres-via-vercel-marketplace.md`
- `docs/adr/0002-pin-auth-and-signed-cookie.md`
- `docs/adr/0003-browser-print-for-80mm.md`
- `docs/adr/0004-design-tooling-deferred.md`

## Open questions

- Rate limiting is in-memory per instance; a durable limiter (Upstash/Vercel
  Firewall rate limit) is required before public launch with real traffic.
- Guest ordering can be abused to spam the kitchen with no staff confirmation.
  This release accepts it (staff can void); a "needs Kasir approval" flag is the
  upgrade path if it happens.
