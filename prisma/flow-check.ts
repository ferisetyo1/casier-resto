import assert from "node:assert/strict";
import { prisma } from "@/lib/db";
import {
  addItems,
  applyDiscount,
  createOrder,
  sendToKitchen,
  tickItem,
  takePayment,
  voidOrder,
  getOrder,
} from "@/lib/orders";
import { computeTotals } from "@/lib/pricing";

async function main() {
  await prisma.order.deleteMany({ where: { clientRef: "flow-check-1" } });
  const table = await prisma.tableResto.findFirstOrThrow({ where: { code: "A1" } });
  const menu = await prisma.menuItem.findMany({
    where: { available: true },
    take: 2,
    select: { id: true, name: true, price: true },
  });
  assert.ok(menu.length === 2, "seed menu missing");

  const order = await createOrder({
    tableId: table.id,
    type: "DINE_IN",
    source: "SELF",
    clientRef: "flow-check-1",
    items: menu.map((item) => ({ menuItemId: item.id, qty: 2 })),
  });
  const expected = computeTotals(
    menu.map((item) => ({ price: item.price, qty: 2 })),
    { servicePercent: order.servicePercent, taxPercent: order.taxPercent },
  );
  assert.equal(order.total, expected.total, "order total matches pricing");
  assert.equal(order.servicePercent > 0, true, "dine-in snapshots a service percent");
  assert.match(order.code, /^A1-\d{3}$/);

  const again = await createOrder({
    tableId: table.id,
    type: "DINE_IN",
    source: "SELF",
    clientRef: "flow-check-1",
    items: [{ menuItemId: menu[0].id, qty: 1 }],
  });
  assert.equal(again.id, order.id, "clientRef makes the guest submit idempotent");

  await sendToKitchen(order.id);

  // A second round is allowed while the kitchen still owns the order (spec story 10).
  const queued = await getOrder(order.id);
  assert.equal(queued?.status, "QUEUED");
  const withExtras = await addItems(order.id, [{ menuItemId: menu[1].id, qty: 1 }]);
  assert.equal(withExtras.items.length, 3, "extra item joins the same order");
  assert.equal(withExtras.status, "QUEUED", "adding items keeps the kitchen working");

  for (const item of (await getOrder(order.id))!.items) {
    await tickItem(item.id, true);
  }
  const ready = await getOrder(order.id);
  assert.equal(ready?.status, "READY", "all items ready moves the order to READY");

  // Partial payment first: the order stays open with the remainder due.
  const partial = await takePayment({
    orderId: order.id,
    method: "CASH",
    amount: 20000,
    staffId: "flow-check",
  });
  assert.equal(partial?.status, "READY", "a partial payment does not close the order");
  const partialPaid = partial!.payments.reduce((sum, payment) => sum + payment.amount, 0);
  assert.equal(partialPaid, 20000);

  const paid = await takePayment({
    orderId: order.id,
    method: "CASH",
    amount: withExtras.total - 20000 + 10000,
    staffId: "flow-check",
  });
  assert.equal(paid?.status, "PAID");
  assert.equal(paid?.change, 10000);
  assert.equal(paid?.paidAmount, withExtras.total);

  // Distinct codes even when several orders are created back to back.
  const back = await Promise.all([
    createOrder({ type: "TAKEAWAY", source: "CASHIER", items: [{ menuItemId: menu[0].id, qty: 1 }] }),
    createOrder({ type: "TAKEAWAY", source: "CASHIER", items: [{ menuItemId: menu[0].id, qty: 1 }] }),
    createOrder({ type: "TAKEAWAY", source: "CASHIER", items: [{ menuItemId: menu[0].id, qty: 1 }] }),
  ]);
  const codes = new Set(back.map((entry) => entry.code));
  assert.equal(codes.size, 3, "concurrent orders get unique codes");
  await prisma.order.deleteMany({ where: { id: { in: back.map((entry) => entry.id) } } });

  const voidTarget = await createOrder({
    type: "TAKEAWAY",
    source: "CASHIER",
    items: [{ menuItemId: menu[0].id, qty: 1 }],
  });
  assert.equal(voidTarget.servicePercent, 0, "takeaway has no service charge");
  await voidOrder(voidTarget.id, "Uji void otomatis");
  assert.equal((await getOrder(voidTarget.id))?.status, "VOID");

  // A 100% comp must still be closeable and must not touch the drawer.
  const compTarget = await createOrder({
    type: "TAKEAWAY",
    source: "CASHIER",
    items: [{ menuItemId: menu[0].id, qty: 1 }],
  });
  await sendToKitchen(compTarget.id);
  for (const item of (await getOrder(compTarget.id))!.items) await tickItem(item.id, true);
  await applyDiscount(
    compTarget.id,
    { type: "PERCENT", value: 100, reason: "Komp manajemen" },
    { staffId: "flow-check", role: "OWNER" },
  );
  const comp = await takePayment({
    orderId: compTarget.id,
    method: "CASH",
    amount: 0,
    staffId: "flow-check",
  });
  assert.equal(comp?.status, "PAID", "zero-total order can be closed");
  assert.equal(comp?.paidAmount, 0);
  assert.equal(comp?.payments.length, 0, "a comp moves no cash");

  const total = await prisma.payment.aggregate({
    where: { orderId: order.id },
    _sum: { amount: true },
  });
  assert.equal(total._sum.amount, withExtras.total, "payment rows record the settled amount");

  await prisma.order.deleteMany({ where: { id: { in: [order.id, voidTarget.id, compTarget.id] } } });
  await prisma.auditLog.deleteMany({
    where: { entityId: { in: [order.id, voidTarget.id, compTarget.id] } },
  });

  console.log("flow-check ok:", {
    code: order.code,
    total: order.total,
    service: order.service,
    tax: order.tax,
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
