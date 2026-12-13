# Quality Audit — pos-core, spec checkpoint

**Date:** 2026-12-13 · **Checkpoint:** `/quality-audit spec` (lifecycle stage 6, pre-implementation)
**Scope:** `.scratch/pos-core/{discovery,spec,design,architecture}.md` + `issues/01-08`, `GLOSSARY.md`, `docs/agents/{domain,issue-tracker,triage-labels}.md`, `docs/adr/0001-0004`.
**Mode:** read-only. No source, config, or test file was created or modified. This audit wrote only `docs/quality-audit/`.
**Code findings:** none — no application code exists (`src/app/` holds only the Next.js starter `page.tsx`/`layout.tsx`, `prisma/` does not exist). Every finding below is a spec/architecture or ticket-coherence finding. Classifications use the finding template's four labels; "Potential risk" here means the artifact permits the wrong behavior and the implementation is not written yet.

**Artifact freshness:** all five artifacts are dated 2026-12-13 and consistent with the repo state (no code contradicts them). Freshness is not a finding.

## Sources of truth consumed
- Spec: `.scratch/pos-core/spec.md` (requirements baseline; 42 user stories, 6 implementation sections)
- Discovery: `.scratch/pos-core/discovery.md` (success measures used as severity anchors)
- Design: `.scratch/pos-core/design.md` (page inventory, route/permission table, wireframe totals example)
- Architecture: `.scratch/pos-core/architecture.md` (Prisma schema, API table, security boundaries, reliability notes)
- Tickets: 8 files, all `Status: ready-for-agent`
- Domain: `GLOSSARY.md` (status vocabulary, money terms), ADR 0001 (Prisma/Postgres), 0002 (PIN + JWT, role hierarchy, in-memory limiter), 0003 (browser print), 0004 (design-tool deferral)
- Tracker conventions: `docs/agents/issue-tracker.md` (local markdown, `NN-` numbering, `Status:` line), `triage-labels.md`

## Discovery summary
- Stack: Next.js 16.5.1, React 19.3.1, Tailwind 4.3.3, `@prisma/client` 7.10.1, `jose` 6.3.1; TypeScript strict; Prisma Postgres via Vercel Marketplace (ADR 0001).
- Modules planned: `src/lib/{db,session,pricing,order-status,order-code,orders,menu,settings,report}.ts`, `src/app/actions/*`, `src/proxy.ts`.
- Data layer: 7 models / 5 enums, money as `Int` rupiah, `DateTime` UTC (architecture.md:31-124).
- Auth: PIN → scrypt → HS256 JWT in HttpOnly cookie; `requireRole` re-reads `Staff` (ADR 0002; architecture.md:149-169).
- Test suite: **none**. `src/**/*.test.ts` count = 0; `npm run test` does not exist (see Tests executed).

## Planned audits / executed
| Area | Prompt | Status | Notes |
| ---- | ------ | ------ | ----- |
| Order lifecycle & status machine | inline (no separate prompt file; single-artifact review) | Executed | spec.md:86-90, architecture.md:15,37,162-164, tickets 05/06 |
| Money integrity (totals, rounding, snapshots) | inline | Executed | spec.md:92-98, architecture.md:86-95,121-122, design.md:160-163 |
| Authorization boundaries | inline | Executed | architecture.md:134-169, tickets 02/03/05/06/07 |
| Concurrency & idempotency | inline | Executed | architecture.md:171-179, spec.md:100-101, ticket 07 |
| Ticket/spec coherence & test seams | inline | Executed | all 8 tickets vs spec.md:121-136, package.json |
| UI/accessibility review | — | Skipped | Stage-8 skills own this (`ui-review`, `accessibility-review`); design.md:252-265 already states a11y criteria |
| Code/diff review | — | Skipped | `code-review` owns Standards+Spec diff axes at stage 8; no diff exists |
| Performance/load benchmarking | — | Skipped | No code; only the polling *contract* is audited (POS-11) |

## Summary counts
| Severity | Confirmed defect | Potential risk | Missing verification | Accepted trade-off | Total |
| -------- | ---------------- | -------------- | -------------------- | ------------------ | ----- |
| Critical | 1 | 2 | 0 | 0 | 3 |
| High | 1 | 3 | 1 | 0 | 5 |
| Medium | 2 | 2 | 0 | 0 | 4 |
| Low | 0 | 0 | 0 | 0 | 0 |

---

## Critical

### POS-01: Order code is specified per-day but constrained globally — every day after the first collides
- **Classification:** Confirmed defect (artifact contradiction, provable without code)
- **Category:** Data integrity / Concurrency
- **Files:** `.scratch/pos-core/spec.md:100-101`, `.scratch/pos-core/architecture.md:79`, `.scratch/pos-core/architecture.md:176-177`, `.scratch/pos-core/design.md:109-111`
- **Description:** The code format is `{tableCodeOr "TA"}-{3-digit daily sequence}` with the sequence recomputed per day, but the Prisma model declares `code String @unique` and nothing else identifies the day. The unique index is therefore global while the generator is per-day. On the second day the first order at table A1 regenerates `A1-001`, which already exists → `P2002` on every retry, and the architecture's remedy is "retry up to 5 times, then surface a user-visible error". The code is also the only key for `/print/receipt/[code]` and `/[qrToken]/status/[code]`, so a reused code makes those lookups ambiguous rather than merely failing.
- **Evidence:** `spec.md:100` "`{tableCodeOr "TA"}-{3-digit daily sequence}`. Sequence is computed per day"; `architecture.md:79` `code String @unique`; `architecture.md:176-177` "on `P2002` retry sequence up to 5 times, then surface a user-visible error". The `Order` model (architecture.md:77-101) has `createdAt`, `sentAt`, `paidAt` — no day key, no sequence column.
- **Reproduction:** not executed (no schema/code). Trace: day 1 → 14 orders at A1 → `A1-014` stored. Day 2, Asia/Jakarta, first order at A1 → sequence 1 → `A1-001`… 14th order → `A1-014` → unique violation ×5 → cashier sees an error and cannot send the order.
- **Expected:** `Order.code` is unique and resolved per day; receipt/status lookups never confuse two days; a sequence is allocated transactionally so concurrent sends do not exhaust the 5-retry budget.
- **Actual:** global unique constraint against a daily sequence; no day component, no counter, sequence derivation (count vs max-suffix) unspecified, so voids/deletes also break it.
- **Remediation:** Add `dayKey String` (Asia/Jakarta date, `YYYY-MM-DD`) and `seq Int` with `@@unique([dayKey, seq])`; keep `code` for display and scope all lookups by `(dayKey, code)` or by `id`. Allocate `seq` inside the same `$transaction` from a `DailyCounter` row (`UPDATE … RETURNING`) rather than counting orders. Rewrite the retry paragraph to retry the allocation, not the insert.
- **Verification:** Unit test `order-code` against a fixed clock: day 1 and day 2 both produce `A1-001` and both insert successfully; 20 concurrent allocations produce 20 distinct `seq` values; a voided order does not cause a gap-triggered collision.
- **Absorbed by:** ticket `04-kasir-order-and-send.md` (code creation, AC "Send to kitchen … returns a code like `A1-014`"), with the schema fields landing in `01-foundation.md`.

### POS-02: `payOrder`'s documented guard permits paying an `open`/`queued` order and bypasses the state machine
- **Classification:** Potential risk (implementation not written; contradiction is explicit in the artifact)
- **Category:** Correctness / Money integrity
- **Files:** `.scratch/pos-core/architecture.md:162-164`, `.scratch/pos-core/spec.md:86-90`, `.scratch/pos-core/issues/06-serve-pay-receipt-void.md:13`
- **Description:** The spec requires `open → queued → preparing → ready → served → paid`, states "All transitions are validated by one pure function so illegal transitions are impossible from any surface", and defines `paid`/`void` as terminal. The architecture then specifies payment idempotency as `where: { id, status: { notIn: [PAID, VOID] } }` — a condition that is satisfied by `OPEN`, `QUEUED`, `PREPARING` and `READY`. Ticket 06 repeats the conditional-update wording and never states which statuses may be paid. Applying that guard literally means a cashier (or a replayed server-action POST) can mark an unsent order paid, which inflates revenue and leaves the kitchen with an order it must still cook while the sale is closed.
- **Evidence:** `architecture.md:162-164` quoted above; `spec.md:86-90` chain + "impossible from any surface"; `issues/06-...md:13` "Paying writes method, tendered, change, and `paidAt` in one conditional update".
- **Reproduction:** not reproduced (no code). Trace: cart with items but never sent → `status = OPEN` → invoke `payOrder` with cash ≥ total → guard `status not in (PAID, VOID)` is true → row updated to `PAID` → board drops the order, kitchen never sees it, daily report counts the revenue.
- **Expected:** payment only from the status the machine allows (`SERVED`, or an explicitly enumerated set), decided by `canPay(status)` from `src/lib/order-status.ts`, and the SQL condition must be exactly the same set (conditional update is defence in depth, not the policy).
- **Actual:** the SQL guard is wider than the state machine and is the only documented enforcement.
- **Remediation:** Define the payable set once (`order-status.ts` exports `PAYABLE_STATUSES`), assert `canPay(status)` before the update, and generate the `where` clause from the same constant (`status: { in: PAYABLE_STATUSES }`). Zero rows updated → `409 already paid` **or** `409 not payable`, with distinct messages so the cashier is not told "already paid" for an unsent order. Decide explicitly whether `READY → PAID` is allowed (pay-at-counter before serving); today the chain forbids it, which is a workflow hole for guests who pay while waiting for food.
- **Verification:** Use-case test at the DB seam: `payOrder` on `OPEN`, `QUEUED`, `PREPARING` returns a refusal and leaves the row unchanged; on `SERVED` succeeds once and a second call returns 409 with no second write; the pure-function test and the DB guard are asserted against the same `PAYABLE_STATUSES` constant.
- **Absorbed by:** ticket `06-serve-pay-receipt-void.md`.

### POS-03: Adding items to a sent order has no defined status outcome — the second round can vanish from the kitchen queue
- **Classification:** Potential risk
- **Category:** Correctness / Requirements gap
- **Files:** `.scratch/pos-core/spec.md:39`, `.scratch/pos-core/spec.md:49`, `.scratch/pos-core/spec.md:88-89`, `.scratch/pos-core/architecture.md:17`, `.scratch/pos-core/issues/05-kitchen-queue.md:11-13`, `.scratch/pos-core/issues/04-kasir-order-and-send.md:17`
- **Description:** Story 10 requires adding items to an order that is already queued. The spec defines `preparing` as "set by Dapur on first item tick" and `ready` as "when all items are ready", which is only true at the instant it is evaluated. Ticket 05 restricts `/kitchen` to "queued and preparing orders", and nothing states what `addItems` does to the order status or which statuses accept additions. Every implementation that does the obvious thing (insert `OrderItem(status=QUEUED)`, leave `Order.status`) produces an order in `READY`/`SERVED` holding uncooked items that is absent from the kitchen queue — exactly the "ticket lost between floor and kitchen" failure the project exists to remove. Adding to `SERVED` or `PAID` is likewise undefined.
- **Evidence:** `spec.md:39` "add items to an order that is already queued"; `spec.md:88-89` `preparing`/`ready` derivation; `architecture.md:17` lists `addItems` with no status rule; `issues/05-...md:11` "/kitchen shows queued and preparing orders"; `issues/04-...md:17` totals written at send.
- **Reproduction:** not reproduced. Trace: A1-014 all items `READY`, order `READY` → Kasir adds 1× Nasi Goreng (`QUEUED`) → order status untouched → `/kitchen` query filters `QUEUED, PREPARING` → order not listed → item never cooked.
- **Expected:** The order's status is a derived function of its items plus a floor state, and a QUEUED item always places the order in the kitchen queue. Allowed statuses for `addItems` are enumerated; adding to `PAID`/`VOID` is refused server-side.
- **Actual:** no rule; two tickets can each satisfy their own AC while the combined flow loses the item.
- **Remediation:** State the rule in the spec's status-machine paragraph: `addItems` allowed on `OPEN, QUEUED, PREPARING, READY`; on success, if the order was `PREPARING`/`READY` it returns to `PREPARING`; totals recomputed in the same transaction from snapshots. Change ticket 05's queue predicate to "orders with at least one `QUEUED` item, or `status = PREPARING`", so the queue cannot drop a live item regardless of `Order.status`. Add the reverse guard: `addItems` on `SERVED` keeps the order `SERVED` but still queues the item, or is refused — pick one and write it.
- **Verification:** Test: order `READY` → `addItems(1×)` → `/kitchen` query returns the order and the new item; order `PAID` → `addItems` refused; order `OPEN` → `addItems` leaves it `OPEN` and recomputes totals.
- **Absorbed by:** ticket `04-kasir-order-and-send.md`; the queue predicate change lands in `05-kitchen-queue.md`.

---

## High

### POS-04: Guest status lookup is keyed by a guessable order code — cross-order disclosure within the table
- **Classification:** Potential risk
- **Category:** Security (IDOR)
- **Files:** `.scratch/pos-core/architecture.md:137`, `.scratch/pos-core/spec.md:100`, `.scratch/pos-core/issues/07-self-order.md:17`, `.scratch/pos-core/design.md:108`
- **Description:** The only public read after ordering is `GET /api/self-order/[qrToken]/[code]`, protected solely by "token/code mismatch → 404". The code is `{tableCode}-{3-digit daily sequence}`, i.e. fully guessable: a guest sitting at table A1 holds a valid token and can request `A1-001` … `A1-999`. Every other guest at A1 that day is readable — customer name (spec.md:56), item list, and total. Ticket 07's AC ("refuses a code from another table") explicitly scopes the check to *another table*, which is the weak version of the control.
- **Evidence:** `architecture.md:137` row for the status route, error column "`404` token/code mismatch"; `spec.md:100` code format; `issues/07-...md:17` "refuses a code from another table"; `design.md:108` route `/[qrToken]/status/[code]`.
- **Reproduction:** not reproduced. Trace: guest scans A1 QR → submits → receives `A1-007` → edits URL to `A1-003` → route matches token and same-table code → 200 with another party's items, name, total.
- **Expected:** The status page is reachable only with a per-order secret issued at submit; table code and order code are display data, not authorization.
- **Actual:** authorization is "same table + sequential integer", which is a 1-in-100 barrier per guest, not a secret.
- **Remediation:** Add `publicToken String @unique` (22-char `crypto.randomBytes` base64url, same construction as `qrToken`) to `Order`, returned once in the `201` body and embedded in the confirmation URL (`/[qrToken]/status/[publicToken]`). Keep `code` for staff/print. Also decide whether the guest page may show the customer's own name back (it can, once keyed by the secret).
- **Verification:** Route test: token A1 + publicToken of another order → 404; correct pair → 200; sequential `code` values under a valid qrToken → 404. Add both to ticket 07's ACs in place of "another table".
- **Absorbed by:** ticket `07-self-order.md` (field lands in `01-foundation.md`).

### POS-05: Guest submit has no idempotency key — a double tap or retry duplicates the kitchen order
- **Classification:** Potential risk
- **Category:** Reliability / Data integrity
- **Files:** `.scratch/pos-core/architecture.md:136`, `.scratch/pos-core/architecture.md:173-175`, `.scratch/pos-core/issues/07-self-order.md:15`, `.scratch/pos-core/design.md:64-76`
- **Description:** The guest write path is the only public mutation and its request body is fixed as `{ name?, note?, items[] }` with no submission identity. A guest on restaurant Wi-Fi taps "Kirim pesanan" twice, or the browser retries a slow POST, and two orders are created, each with its own daily sequence, each printing a kitchen ticket. Nothing detects the duplicate; staff must void one. The architecture's transaction boundary protects the order+items write, not the request.
- **Evidence:** `architecture.md:136` request body (no idempotency field); `architecture.md:173-175` "createOrder and addItems write order + items + totals in one `$transaction`" (no dedupe); `issues/07-...md:15` validation list contains no dedupe criterion.
- **Reproduction:** not reproduced. Trace: submit → 201 (response lost) → client retries identical body → second `createOrder` → two `QUEUED` orders, two codes, two tickets.
- **Expected:** One guest submission produces at most one order; a replay returns the original `{ code, total }` with `200`.
- **Actual:** no mechanism, no field, no AC.
- **Remediation:** Accept a client-generated `submissionId` (UUID v4) in the body and add `@@unique([tableId, submissionId])` on `Order` (nullable for cashier orders); on `P2002` for that index, return the existing order's `{ code, total }` instead of an error. Keep the same shape for a possible future cashier retry. Document that the guest cart must generate the id once per cart, not per tap.
- **Verification:** Route test: two identical POSTs with the same `submissionId` → one order row, second response 200 with the same code; different ids → two orders.
- **Absorbed by:** ticket `07-self-order.md`.

### POS-06: Server-action and route authorization has no enumerable verification seam
- **Classification:** Missing verification
- **Category:** Security / Testing
- **Files:** `.scratch/pos-core/architecture.md:141-145`, `.scratch/pos-core/spec.md:69-70`, `.scratch/pos-core/issues/02-auth.md:14`, `.scratch/pos-core/issues/03-owner-menu-tables-settings.md:15`, `.scratch/pos-core/issues/05-kitchen-queue.md:16-17`, `.scratch/pos-core/issues/06-serve-pay-receipt-void.md:14`
- **Description:** The architecture names 16 server actions and states "Each action starts with `requireRole(...)`; an action without a guard is a defect", and the spec promises server-side refusal (stories 39-40). The tickets only test two negative cases (Kasir→`/admin`, Dapur→`/pos` in ticket 02; owner mutations in ticket 03). No AC enumerates the action list, and no test seam exists that fails when a new action ships without a guard — which is how `addItems`, `tickItem`, `payOrder`, `voidOrder` or the print routes get forgotten. Related: the role hierarchy is written as `OWNER ⊃ CASHIER ⊃ KITCHEN` (ADR 0002:18) — the inverse of the usual reading — so `requireRole("KITCHEN")` grants CASHIER and OWNER, which must be an explicit tested map, not an inference.
- **Evidence:** `architecture.md:144-145`; `issues/02-...md:14` single negative case; `issues/03-...md:15` "Every one of these mutations refuses a non-OWNER session"; print routes appear in `spec.md:112` and `design.md:109-110` but in no AC's authorization clause; `issues/06-...md:14` covers only "paid orders only", not roles.
- **Reproduction:** not reproduced (no code, no tests). The missing check: a table-driven test over the exported action registry with `{session: none}`, `{role: KITCHEN}`, `{role: CASHIER}` asserting rejection, plus `GET /api/board`, `GET /api/kitchen`, `/print/receipt/[code]`, `/print/kitchen/[code]` with no session and with the wrong role.
- **Expected:** Authorization cannot regress silently; every guarded entry point is covered by one test whose failure names the unguarded action.
- **Actual:** prose rule + two example ACs; nothing forces coverage, and print routes are unspecified for role enforcement.
- **Remediation:** Add to ticket 02: export a single `ACTIONS` registry (name → handler) that `src/app/actions/*` registers into, and a test that iterates it. Add an explicit `ROLE_RIGHTS: Record<StaffRole, StaffRole[]>` table with the hierarchy spelled out in both directions, plus a test per role/surface (Kasir→`/kitchen` allowed for read, Kasir→`/admin` refused, Dapur→`/pos` refused, Dapur→`/print/receipt` refused, logged-out→every guarded route refused). Add the print routes and the two polling handlers to ticket 05/06 ACs.
- **Verification:** The registry test fails when a new action is added without `requireRole`; each of the 16 actions and 4 routes has at least one refusal assertion.
- **Absorbed by:** ticket `02-auth.md`; route/print assertions added to `05-kitchen-queue.md` and `06-serve-pay-receipt-void.md`.

### POS-07: Money provenance is under-specified — settings percentages are not snapshotted, and the cashier action's price contract is undefined
- **Classification:** Potential risk
- **Category:** Money integrity / Data integrity
- **Files:** `.scratch/pos-core/spec.md:92-98`, `.scratch/pos-core/architecture.md:86-95`, `.scratch/pos-core/architecture.md:167-168`, `.scratch/pos-core/issues/03-owner-menu-tables-settings.md:14`, `.scratch/pos-core/issues/04-kasir-order-and-send.md:16`
- **Description:** Item prices are snapshotted (`nameSnapshot`, `priceSnapshot`) and totals are stored at send and "re-stored at payment time", but the service and PPN percentages are read live from `Settings` and never stored on the order. A settings edit between send and pay therefore silently changes a sent order's total, and a reprint after another edit cannot reproduce the receipt the guest holds. Separately, the rule "money is computed server-side from db prices, never accepted from the client" exists only as prose (architecture.md:167); the cashier's `createOrder`/`addItems` input shape is not in the API table (only the guest route is), and the cart UI displays prices (design.md:154-163), so passing `price` through is the path of least resistance with no AC or test forbidding it.
- **Evidence:** `architecture.md:86-95` Order columns (`subtotal`, `service`, `tax`, `total`, …) contain no percent fields; `spec.md:96-98` "Totals are stored on the order at send time and re-stored at payment time"; `issues/03-...md:14` settings saveable at any time; `architecture.md:134-140` API table lists only the guest POST and the GETs — no cashier action contract.
- **Reproduction:** not reproduced. Trace: order sent at 19:00 with PPN 11% → owner sets PPN 12% at 20:00 → cashier pays at 20:05 → pay path re-stores totals → total +1% vs the amount the guest was quoted and the printed pre-payment view; reprint after a further change cannot be reconciled.
- **Expected:** Recomputation at payment yields the same numbers as at send; a receipt can be reproduced byte-for-byte later; the cashier path accepts only `{menuItemId, qty, note}` and never a price.
- **Actual:** percentages are live state, totals are cached state; no snapshot links them; the cashier contract is implicit.
- **Remediation:** Add `servicePercent`/`taxPercent` (or `serviceBps`/`taxBps`, see POS-08) as immutable snapshots on `Order`, written at send and used by every later recompute and by print. Define the two input DTOs in the architecture's contract table (`OrderInput = { menuItemId, qty, note? }`) and state that any unexpected `price` key is ignored/rejected. Recompute at payment only from snapshots.
- **Verification:** Test: send order → change settings → pay → stored totals equal the send-time totals and equal `pricing(snapshots, order.servicePercent, order.taxPercent)`. Contract test: sending a body with `price` does not change the computed total.
- **Absorbed by:** ticket `04-kasir-order-and-send.md` (schema fields via `01-foundation.md`).

### POS-08: Pricing arithmetic is ambiguous and internally contradictory; the planned property test is tautological
- **Classification:** Confirmed defect (artifact contradiction)
- **Category:** Correctness / Testing
- **Files:** `.scratch/pos-core/spec.md:92-98`, `.scratch/pos-core/architecture.md:121-122`, `.scratch/pos-core/spec.md:125-126`, `.scratch/pos-core/design.md:160-163`
- **Description:** Three conflicts make the totals untestable as written. (1) "Percentages are integers (0–100 with one decimal allowed as a number)" is self-contradictory, and `Settings.servicePercent`/`taxPercent` are declared `Float`, so `5.1` is stored as a binary float and `11.5%` of `54_600` depends on representation before `Math.round` ever runs. (2) The rounding rule ("`Math.round` applied per component, service first then tax on `subtotal + service`") does not say whether tax multiplies the *rounded* service or the exact one, and does not define half-rupiah behaviour. (3) The only stated pricing property, `total === subtotal + service + tax`, is true by construction if `total` is computed as that sum — it passes for any implementation, including one that applies tax before service or drops a component. `change` is listed as an output but needs `tendered ≥ total`, which the spec never makes a pricing input or an error case.
- **Evidence:** `spec.md:92-98`; `architecture.md:121-122` `servicePercent Float @default(0)`; `spec.md:125-126` property statement; `design.md:160-163` worked example 52 000 / 2 600 / 6 006 / 60 606 (consistent with service-first, tax on rounded base — the only concrete fixture in the repo).
- **Reproduction:** executed with `node -e` (2026-12-13), scanning `subtotal` 1–99 999 for the first case where tax-on-rounded-base and tax-on-unrounded-base disagree at 5%/11%: `subtotal = 30` → `service = Math.round(30 × 0.05) = Math.round(1.5) = 2` → rounded base `32 × 11% = 3.52 → 4`, total `36`; unrounded base `31.5 × 11% = 3.465 → 3`, total `35`. Both implementations satisfy the spec's stated property `total === subtotal + service + tax`, so the planned test cannot distinguish them. The same run shows half-rupiah behaviour is live (`1.5 → 2`), which the spec does not pin.
- **Expected:** One unambiguous formula, integer arithmetic, golden fixtures that pin it, and a test that fails if component order or rounding changes.
- **Actual:** float percentages, undefined half-rounding, an AC that cannot fail, and one worked example that is not asserted anywhere (`design.md` is not a test source).
- **Remediation:** Store percentages as basis points (`serviceBps`, `taxBps` `Int`, 0–10 000) and compute in integer rupiah: `service = Math.round(subtotal × serviceBps / 10000)`, `tax = Math.round((subtotal + service) × taxBps / 10000)`, `total = subtotal + service + tax`. Write those three lines into the spec verbatim (they are the contract), state that `.5` rounds up, and add golden tests: the design example, 0%/0%, 100% qty multiples, `subtotal` values where ordering matters, and `change = tendered − total` with a `tendered < total` rejection case owned by the payment path. Replace the tautological property with an invariant that can fail: `total === subtotal + service + tax` **and** `service + tax` equals an independently recomputed value from the raw inputs, **and** `0 ≤ service ≤ subtotal`, `0 ≤ tax`.
- **Verification:** The golden fixtures fail under any of: tax-before-service, unrounded base, float percent, truncation instead of rounding. Test names cite the percentage inputs.
- **Absorbed by:** ticket `04-kasir-order-and-send.md` (schema field type via `01-foundation.md`).

---

## Medium

### POS-09: Void-after-paid has no decision and the money path records no actor
- **Classification:** Potential risk
- **Category:** Requirements gap / Auditability
- **Files:** `.scratch/pos-core/spec.md:45-46`, `.scratch/pos-core/spec.md:87`, `.scratch/pos-core/architecture.md:93-94`, `.scratch/pos-core/issues/06-serve-pay-receipt-void.md:15`
- **Description:** `paid` is terminal and void is reachable only from `open…served`, so a paid mistake (wrong table, wrong method, guest walks out) has no correction path in the product at all: revenue is overstated until the day closes and nothing in the report can offset it. That may be the right MVP decision, but it is nowhere stated as a decision, so ticket 06 will implement "void is refused for paid orders" and the owner will discover the gap in production. Independently, `Order` has `voidReason` but no `voidedBy`, `voidedAt`, `paidBy`, or `paymentRef` — "who voided this and when" is unanswerable, and a PIN-authenticated system whose only audit trail is a free-text reason cannot investigate shrinkage.
- **Evidence:** `spec.md:87` "void reachable from open, queued, preparing, ready, served; paid and void are terminal"; `spec.md:45-46` void story scoped to unpaid; `architecture.md:93-94` only `voidReason`, `paidAt`; `issues/06-...md:15` void AC has no actor.
- **Reproduction:** not reproduced. Trace: order paid by CASH, guest disputes → cashier has no action that reduces the day's revenue; report (ticket 08:12) sums paid orders and counts voids separately, so the cashier's only workaround is an untracked cash adjustment outside the app.
- **Expected:** Either a documented "no refund in v1, voids are pre-payment only; a paid error is a manual cash correction" with the report explaining it, or a minimal post-payment correction (a `REFUNDED` status or a negative adjustment row) — plus actor attribution on pay and void.
- **Actual:** neither documented; attribution absent from the schema.
- **Remediation:** Add `paidByStaffId`, `voidedByStaffId`, `voidedAt` (`DateTime?`) to `Order` and set them in the same conditional update. Write one sentence in the spec's status-machine paragraph declaring paid orders unvoidable in v1 and how the owner should handle a paid error; revisit when a gateway (spec.md:140-141 out-of-scope) arrives.
- **Verification:** Schema check in ticket 01; ticket 06 test asserts `voidOrder` on `PAID` is refused **and** that a refused void leaves `voidReason` null; report test shows the declared treatment of a paid-then-disputed order.
- **Absorbed by:** ticket `06-serve-pay-receipt-void.md` (schema fields via `01-foundation.md`).

### POS-10: Item status has no reversal — a mis-tap permanently marks food ready
- **Classification:** Potential risk
- **Category:** Correctness / Usability of a critical flow
- **Files:** `.scratch/pos-core/architecture.md:37`, `.scratch/pos-core/spec.md:84`, `.scratch/pos-core/issues/05-kitchen-queue.md:12-13`
- **Description:** `OrderItemStatus { QUEUED READY }` and the ticket's only AC is a forward tick. Dapur works on a tablet with wet or gloved hands, 44 px rows (design.md:185), so a mis-tap is expected. With no untick, the item stays ready, the order can become `ready` while the food is still cooking, and the Kasir is invited to serve and the guest to be told it is ready. The only recovery is voiding the order (which loses the sale) and re-entering it.
- **Evidence:** `architecture.md:37`; `spec.md:84` "`queued` → `ready`"; `issues/05-...md:12-13` no reverse action.
- **Reproduction:** not reproduced. Trace: 3-item order, tap item 2 by mistake on item 3 → order becomes `READY` → Kasir serves → item 2 uncooked.
- **Expected:** A tick is reversible while the order is not terminal, and the order's derived status recomputes on reversal (`READY → PREPARING`).
- **Actual:** one-way item state, derived status recomputed only on tick.
- **Remediation:** Allow `READY → QUEUED` while `Order.status ∉ {SERVED, PAID, VOID}` in the same pure machine, with a kitchen AC and a test; document that ticking is not a claim about food temperature, just a queue flag.
- **Verification:** Kitchen test: tick all → order `READY`; untick one → order `PREPARING` and it reappears in the kitchen queue.
- **Absorbed by:** ticket `05-kitchen-queue.md`.

### POS-11: Polling and API contract drifted between design and architecture, and the poll has no load controls
- **Classification:** Confirmed defect (artifact contradiction)
- **Category:** Architecture / Performance
- **Files:** `.scratch/pos-core/design.md:112`, `.scratch/pos-core/architecture.md:138-139`, `.scratch/pos-core/architecture.md:178-179`, `.scratch/pos-core/issues/05-kitchen-queue.md:17`
- **Description:** The design's page inventory names one polling endpoint, `GET /api/orders/feed`; the architecture defines two, `GET /api/board` and `GET /api/kitchen`; ticket 05 pins only `/api/kitchen`. Whichever an implementer picks, one artifact and possibly one test is wrong, and `/pos` has no named endpoint in the architecture's flow beyond the board row. Beyond naming: the 5-second poll returns the full board with nested items every time, with no `since` cursor, no ETag/`304`, no `Cache-Control: no-store` requirement, no jitter, and no backoff beyond "reports and retries". At 20 tables plus guests on one venue's Wi-Fi that is 12 requests/minute/device of full payloads against serverless functions, and a recovering network produces a thundering herd.
- **Evidence:** `design.md:112` `/api/orders/feed`; `architecture.md:138-139` `/api/board`, `/api/kitchen`; `issues/05-...md:17` `/api/kitchen`; `architecture.md:178-179` visibility gating + error badge only.
- **Reproduction:** not reproduced (no endpoints). Direct artifact comparison: three documents, three route sets.
- **Expected:** One canonical route table used by design, architecture, and tickets; a poll that is cheap and self-throttling.
- **Actual:** route drift; no conditional-request or backoff requirement.
- **Remediation:** Keep `/api/board` and `/api/kitchen` (architecture is the newer contract), fix `design.md:112`, and add `/api/board` to ticket 04's ACs. Specify `ETag` from `max(updatedAt)` + `If-None-Match → 304`, `Cache-Control: no-store`, 1–3 s random jitter, exponential backoff on error capped at 60 s, and a hard cap on returned orders (active only, no paid history). Record the expected request volume in the architecture's reliability notes.
- **Verification:** Route test: second poll with the same ETag returns 304 with an empty body; a fake clock assertion that intervals include jitter and back off after a 500.
- **Absorbed by:** ticket `05-kitchen-queue.md`; `/api/board` AC added to `04-kasir-order-and-send.md`.

### POS-12: Ticket acceptance criteria depend on npm scripts and a schema file that do not exist
- **Classification:** Confirmed defect (executed)
- **Category:** Requirements gap / Documentation drift
- **Files:** `package.json:5-10`, `.scratch/pos-core/issues/01-foundation.md:16`, `.scratch/pos-core/issues/08-report-and-seed.md:15`, `AGENTS.md:59-63`
- **Description:** Ticket 01's gate is "`npm run typecheck`, `npm run lint`, `npm run build` all pass"; `package.json` defines only `dev`, `build`, `start`, `lint`. `npm run typecheck` exits 1 with "Missing script". Ticket 08 requires `npm run db:seed`, which does not exist either, and there is no `prisma/` directory or `prisma/schema.prisma` for ticket 01's "schema applies cleanly" step. `AGENTS.md:59-63` documents `typecheck`, `test`, `db:push`, `db:seed` as project commands — four of them do not exist. An implementer following the tickets literally cannot satisfy ticket 01, and an implementer adding the scripts silently changes the documented command surface.
- **Evidence:** `package.json` scripts block (`dev`, `build`, `start`, `lint` only); executed `npm run typecheck` → `npm error Missing script: "typecheck"`, exit 1; `npm run test` → `npm error Missing script: "test"`, exit 1; `Test-Path prisma` → `False`; `Test-Path prisma\schema.prisma` → `False`; `node_modules/prisma` present at 7.10.1 (CLI available, no schema).
- **Reproduction:** executed above, 2026-12-13.
- **Expected:** Every command an AC names exists before the ticket is `ready-for-agent`; ticket 01 creates the schema, the scripts, and the seed entry point, or the ACs name the real commands.
- **Actual:** ACs reference four missing scripts; no schema file is owned by any ticket (ticket 01 says "matches the architecture doc" without stating the path); `npm run test` exists nowhere despite spec.md:136 requiring `node --test`.
- **Remediation:** Make ticket 01 explicitly create `prisma/schema.prisma`, `npm run typecheck` (`tsc --noEmit`), `npm run test` (`node --test "src/**/*.test.ts"`), `npm run db:push`, `npm run db:seed`, and `postinstall: prisma generate`; reorder its ACs so the scripts are the first checklist item. Ticket 08 then owns the seed implementation, not the script definition. If AGENTS.md's command block is generated elsewhere, leave it alone and treat it as satisfied once the scripts exist.
- **Verification:** `npm run typecheck`, `npm run test`, `npm run db:push`, `npm run db:seed` all exist and exit 0 on the seeded repo in ticket 01/08 verification; `prisma/schema.prisma` present with 7 models / 5 enums.
- **Absorbed by:** ticket `01-foundation.md`.

---

## Accepted trade-offs reviewed (not findings)
| Decision | Documented in | Revisit when |
| -------- | ------------- | ------------ |
| Guest can spam the kitchen; staff void the noise; "needs Kasir approval" is the upgrade path | `architecture.md:202-204` | first reported abuse, or >1 self-order/minute per table |
| Rate limiting is in-memory per instance (login only) | `architecture.md:198-201`, `ADRs 0002:24-26` | public launch with real traffic — durable limiter required |
| Browser print instead of ESC/POS / no cash-drawer kick | ADR 0003:11-24 | an outlet asks for drawer kick or the dialog proves unusable |
| No design-tool (Figma) authoring for this release | ADR 0004:12-26 | next UI change; `ui-review` then verifies against frames |
| No browser E2E in the first release | `spec.md:134-136` | the manual smoke script fails to catch a regression twice |

## Tests executed during the audit
| Command | Exit | Outcome | Notes |
| ------- | ---- | ------- | ----- |
| `npm run typecheck` | 1 | fail | `npm error Missing script: "typecheck"` (see POS-12) |
| `npm run test` | 1 | fail | `npm error Missing script: "test"` (see POS-12) |
| `(Get-ChildItem -Recurse src -Filter *.test.ts).Count` | 0 | 0 files | no test suite exists; nothing to execute |
| `Test-Path prisma`, `Test-Path prisma\schema.prisma` | — | `False`, `False` | no schema to validate |
| `node -e` search for a rounding-order counterexample (POS-08) | 0 | found at `subtotal = 30` | tax 4 (rounded base) vs 3 (unrounded base), totals 36 vs 35 |
| read-only reads of all 4 artifacts + 8 tickets + GLOSSARY + 3 agent docs + 4 ADRs + `package.json` | — | complete | evidence basis for every finding |

No behavioral test was run and none is reported as passing. The app has no domain code to test; running `npm run build` would only build the Next.js starter, which proves nothing about the spec, so it was not used as evidence.

## Remediation order (no fixes applied)
| Order | Finding | Action | Effort |
| ----- | ------- | ------ | ------ |
| 1 | POS-01 | `(dayKey, seq)` unique + transactional counter; scope code lookups by day | S |
| 2 | POS-02 | Payable-status constant drives both `canPay` and the SQL guard; decide `READY → PAID` | S |
| 3 | POS-03 | Write the add-items status rule; queue predicate = "has a QUEUED item" | S |
| 4 | POS-08 | Integer basis points + explicit formula + golden fixtures | S |
| 5 | POS-04 | `publicToken` per order for the guest status route | S |
| 6 | POS-06 | Action registry test + explicit role-rights table + print/route assertions | M |
| 7 | POS-07 | Snapshot `serviceBps`/`taxBps` on Order; name the DTOs | S |
| 8 | POS-05 | `submissionId` + unique index for guest submit | S |
| 9 | POS-12 | Ticket 01 owns schema + scripts + test runner | S |
| 10 | POS-11 | One route table; ETag/304, jitter, backoff | M |
| 11 | POS-09 | Declare no-refund-in-v1; add `paidBy`/`voidedBy`/`voidedAt` | S |
| 12 | POS-10 | Allow item untick while order is non-terminal | S |

Findings POS-01..06 and POS-08 are spec/ticket amendments, not code work: apply them to `.scratch/pos-core/` before stage 7. Ticket conversion: per the requested scope, remediation is recorded here as ticket absorption (column above) rather than published as new tracker files; the mapping is POS-01→04(+01), 02→06, 03→04(+05), 04→07(+01), 05→07, 06→02(+05,06), 07→04(+01), 08→04(+01), 09→06(+01), 10→05, 11→05(+04), 12→01.
