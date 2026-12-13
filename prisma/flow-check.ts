import assert from "node:assert/strict";
import { prisma } from "@/lib/db";
import {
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
  for (const item of (await getOrder(order.id))!.items) {
    await tickItem(item.id, true);
  }
  const ready = await getOrder(order.id);
  assert.equal(ready?.status, "READY", "all items ready moves the order to READY");

  const paid = await takePayment({
    orderId: order.id,
    method: "CASH",
    amount: order.total + 10000,
    staffId: "flow-check",
  });
  assert.equal(paid?.status, "PAID");
  assert.equal(paid?.change, 10000);
  assert.equal(paid?.paidAmount, order.total);

  const voidTarget = await createOrder({
    type: "TAKEAWAY",
    source: "CASHIER",
    items: [{ menuItemId: menu[0].id, qty: 1 }],
  });
  assert.equal(voidTarget.servicePercent, 0, "takeaway has no service charge");
  await voidOrder(voidTarget.id, "Uji void otomatis");
  assert.equal((await getOrder(voidTarget.id))?.status, "VOID");

  const total = await prisma.payment.aggregate({
    where: { orderId: order.id },
    _sum: { amount: true },
  });
  assert.equal(total._sum.amount, order.total, "payment row records the settled amount");

  await prisma.order.deleteMany({ where: { id: { in: [order.id, voidTarget.id] } } });
  await prisma.auditLog.deleteMany({
    where: { entityId: { in: [order.id, voidTarget.id] } },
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
