# 08: Owner daily report and a seeded demo restaurant

**What to build:** The owner opens `/admin/report` and sees today's numbers —
paid orders, revenue split by method, voids, and top items — and the repo ships a
seed script that creates a demo restaurant so the deployed app can be evaluated
immediately.

**Blocked by:** 06, 07

**Status:** ready-for-agent

- [ ] `/admin/report` shows today's paid order count, revenue by CASH and QRIS, void count with reasons, and the top five items by quantity
- [ ] An order voided or paid today moves the numbers accordingly, and the report's revenue equals the sum of paid orders
- [ ] Dates use Asia/Jakarta day boundaries, not UTC
- [ ] `npm run db:seed` creates 2 categories, 8 menu items, 4 tables, and owner/kasir/dapur accounts with documented PINs, idempotently
- [ ] README documents local setup, the seed PINs, and how to print on 80 mm
- [ ] A smoke pass (login → order → send → kitchen ready → pay → receipt) runs against the seeded data
