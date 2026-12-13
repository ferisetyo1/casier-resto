import { prisma } from "@/lib/db";
import {
  computeTotals,
  computeChange,
  remaining,
  type DiscountInput,
  type Totals,
} from "@/lib/pricing";
import {
  assertTransition,
  isEditable,
  isPayable,
  isVoidable,
  statusAfterTick,
  type OrderStatus,
} from "@/lib/order-status";
import {
  formatOrderCode,
  tablePrefix,
  jakartaDayKey,
  jakartaDayRange,
  isUniqueViolation,
} from "@/lib/order-code";
import { getSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { DomainError } from "@/lib/errors";
import { listOpenServiceRequests } from "@/lib/service-requests";
import type { OrderSource, OrderType, PaymentMethod, Station } from "@/generated/prisma/enums";

export { DomainError };

export type NewOrderItem = {
  menuItemId: string;
  qty: number;
  note?: string | null;
  optionId?: string | null;
};

const MAX_QTY = 50;
const MAX_NOTE = 200;
const MAX_NAME = 60;

function normalizeNote(note: string | null | undefined): string | null {
  const trimmed = (note ?? "").trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_NOTE) throw new DomainError(`Catatan maksimal ${MAX_NOTE} karakter`);
  return trimmed;
}

function normalizeQty(qty: number): number {
  const value = Math.trunc(Number(qty));
  if (!Number.isFinite(value) || value < 1 || value > MAX_QTY) {
    throw new DomainError(`Jumlah harus 1 sampai ${MAX_QTY}`);
  }
  return value;
}

export const orderSelect = {
  id: true,
  dayKey: true,
  code: true,
  status: true,
  source: true,
  type: true,
  customerName: true,
  customerPhone: true,
  deliveryAddress: true,
  note: true,
  gross: true,
  discountType: true,
  discountValue: true,
  discountAmount: true,
  discountReason: true,
  subtotal: true,
  servicePercent: true,
  service: true,
  taxPercent: true,
  tax: true,
  total: true,
  paymentMethod: true,
  paidAmount: true,
  change: true,
  voidReason: true,
  paidAt: true,
  sentAt: true,
  createdAt: true,
  table: { select: { code: true, id: true } },
  items: {
    select: {
      id: true,
      nameSnapshot: true,
      priceSnapshot: true,
      optionName: true,
      optionPriceDelta: true,
      qty: true,
      note: true,
      station: true,
      status: true,
      menuItemId: true,
    },
  },
  payments: {
    select: { id: true, method: true, amount: true, change: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  },
} as const;

export type OrderView = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

export async function getOrder(id: string) {
  return prisma.order.findUnique({ where: { id }, select: orderSelect });
}

export async function getBoard() {
  const [orders, requests] = await Promise.all([
    prisma.order.findMany({
      // SERVED stays on the board: an unpaid served order still has to be paid.
      where: { status: { in: ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED"] } },
      select: orderSelect,
      orderBy: { createdAt: "asc" },
      take: 60,
    }),
    listOpenServiceRequests(),
  ]);
  return {
    open: orders.filter((o) => o.status === "OPEN"),
    active: orders.filter((o) => o.status === "QUEUED" || o.status === "PREPARING"),
    ready: orders.filter((o) => o.status === "READY" || o.status === "SERVED"),
    requests,
  };
}

export async function getKitchenQueue(station?: Station) {
  const orders = await prisma.order.findMany({
    where: {
      status: { in: ["QUEUED", "PREPARING"] },
      ...(station ? { items: { some: { station } } } : {}),
    },
    select: orderSelect,
    orderBy: { sentAt: "asc" },
    take: 40,
  });
  if (!station) return orders;
  return orders
    .map((order) => ({ ...order, items: order.items.filter((item) => item.station === station) }))
    .filter((order) => order.items.length > 0);
}

export async function getTableMap() {
  const [tables, orders, requests] = await Promise.all([
    prisma.tableResto.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, seats: true, qrToken: true } }),
    prisma.order.findMany({
      where: { tableId: { not: null }, status: { in: ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED"] } },
      select: { id: true, code: true, status: true, total: true, tableId: true, createdAt: true, sentAt: true },
      orderBy: { createdAt: "asc" },
    }),
    listOpenServiceRequests(),
  ]);
  return tables.map((table) => ({
    ...table,
    orders: orders.filter((order) => order.tableId === table.id),
    requests: requests.filter((request) => request.tableId === table.id),
  }));
}

async function resolveItems(items: readonly NewOrderItem[]) {
  if (!items.length) throw new DomainError("Tambahkan minimal satu item");
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: items.map((item) => item.menuItemId) } },
    select: {
      id: true,
      name: true,
      price: true,
      available: true,
      category: { select: { station: true } },
      options: { select: { id: true, name: true, priceDelta: true } },
    },
  });
  const byId = new Map(menuItems.map((item) => [item.id, item]));

  return items.map((item) => {
    const menuItem = byId.get(item.menuItemId);
    if (!menuItem) throw new DomainError("Menu tidak ditemukan");
    if (!menuItem.available) throw new DomainError(`${menuItem.name} sedang habis`, 409);

    const option = item.optionId
      ? menuItem.options.find((candidate) => candidate.id === item.optionId)
      : null;
    if (item.optionId && !option) throw new DomainError("Pilihan menu tidak ditemukan");
    if (!option && menuItem.options.length > 0) {
      throw new DomainError(`Pilih opsi untuk ${menuItem.name}`);
    }

    return {
      menuItemId: menuItem.id,
      nameSnapshot: menuItem.name,
      priceSnapshot: menuItem.price + (option?.priceDelta ?? 0),
      optionName: option?.name ?? null,
      optionPriceDelta: option?.priceDelta ?? 0,
      qty: normalizeQty(item.qty),
      note: normalizeNote(item.note),
      station: menuItem.category.station as Station,
    };
  });
}

async function nextSequence(dayKey: string): Promise<number> {
  // The counter increments atomically; on the very first order of a day we seed it
  // from the existing rows so a fresh deploy keeps numbering where the day left off.
  const base = await prisma.order.count({ where: { dayKey } });
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const counter = await prisma.orderCounter.upsert({
        where: { dayKey },
        create: { dayKey, value: base + 1 },
        update: { value: { increment: 1 } },
        select: { value: true },
      });
      return counter.value;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new DomainError("Gagal membuat nomor pesanan", 500);
}

export async function createOrder(input: {
  tableId?: string | null;
  type?: OrderType;
  source: OrderSource;
  customerName?: string | null;
  customerPhone?: string | null;
  deliveryAddress?: string | null;
  note?: string | null;
  clientRef?: string | null;
  createdByStaffId?: string | null;
  items: readonly NewOrderItem[];
}) {
  const tableId = input.tableId ?? null;
  const clientRef = input.clientRef?.trim().slice(0, 64) || null;
  const type: OrderType = input.type ?? (tableId ? "DINE_IN" : "TAKEAWAY");

  if (tableId && clientRef) {
    const existing = await prisma.order.findFirst({
      where: { tableId, clientRef },
      select: orderSelect,
    });
    if (existing) return existing;
  }

  const lines = await resolveItems(input.items);
  const settings = await getSettings();
  const servicePercent = type === "DINE_IN" ? settings.servicePercent : 0;
  const totals = computeTotals(
    lines.map((line) => ({ price: line.priceSnapshot, qty: line.qty })),
    { servicePercent, taxPercent: settings.taxPercent },
  );

  const table = tableId
    ? await prisma.tableResto.findUnique({ where: { id: tableId }, select: { code: true } })
    : null;
  if (tableId && !table) throw new DomainError("Meja tidak ditemukan", 404);
  if (type === "DINE_IN" && !tableId) throw new DomainError("Pilih meja untuk dine-in");
  if (type === "DELIVERY" && !input.customerPhone?.trim()) {
    throw new DomainError("Nomor telepon wajib untuk delivery");
  }

  const dayKey = jakartaDayKey(new Date());
  const prefix = tablePrefix(table?.code ?? "TA");

  for (let attempt = 0; ; attempt++) {
    const sequence = await nextSequence(dayKey);
    try {
      return await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
          data: {
            dayKey,
            code: formatOrderCode(prefix, sequence),
            clientRef,
            tableId,
            type,
            source: input.source,
            status: "OPEN",
            customerName: (input.customerName ?? "").trim().slice(0, MAX_NAME) || null,
            customerPhone: (input.customerPhone ?? "").trim().slice(0, 30) || null,
            deliveryAddress: (input.deliveryAddress ?? "").trim().slice(0, 200) || null,
            note: normalizeNote(input.note),
            createdByStaffId: input.createdByStaffId ?? null,
            gross: totals.gross,
            subtotal: totals.subtotal,
            servicePercent,
            service: totals.service,
            taxPercent: settings.taxPercent,
            tax: totals.tax,
            total: totals.total,
            items: { create: lines },
          },
          select: orderSelect,
        });
        await logAudit(
          {
            staffId: input.createdByStaffId,
            action: "order.create",
            entity: "Order",
            entityId: order.id,
            detail: `${order.code} ${type} total ${totals.total}`,
          },
          tx,
        );
        return order;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Either the same guest tapped twice, or another till took this code.
        if (tableId && clientRef) {
          const existing = await prisma.order.findFirst({
            where: { tableId, clientRef },
            select: orderSelect,
          });
          if (existing) return existing;
        }
        if (attempt < 4) continue;
      }
      throw error;
    }
  }
}

async function recalcOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      servicePercent: true,
      taxPercent: true,
      discountType: true,
      discountValue: true,
      items: { select: { priceSnapshot: true, qty: true } },
    },
  });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  const totals = computeTotals(
    order.items.map((item) => ({ price: item.priceSnapshot, qty: item.qty })),
    order,
  );
  return prisma.order.update({
    where: { id: orderId },
    data: moneyColumns(totals),
    select: orderSelect,
  });
}

/** Maps the pricing result onto the persisted money columns. */
function moneyColumns(totals: Totals) {
  return {
    gross: totals.gross,
    discountAmount: totals.discount,
    subtotal: totals.subtotal,
    service: totals.service,
    tax: totals.tax,
    total: totals.total,
  };
}

/** A second round is allowed while the kitchen still owns the order. */
const ADDABLE_STATUSES: readonly OrderStatus[] = ["OPEN", "QUEUED", "PREPARING"];

export async function addItems(orderId: string, items: readonly NewOrderItem[]) {
  const lines = await resolveItems(items);
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  if (!ADDABLE_STATUSES.includes(order.status as OrderStatus)) {
    throw new DomainError("Pesanan sudah siap atau lunas. Buat pesanan baru untuk tambahan.");
  }
  await prisma.orderItem.createMany({ data: lines.map((line) => ({ ...line, orderId })) });
  return recalcOrder(orderId);
}

export async function setItemQty(orderId: string, itemId: string, qty: number) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  if (!isEditable(order.status)) throw new DomainError("Pesanan sudah dikirim ke dapur");

  const item = await prisma.orderItem.findFirst({ where: { id: itemId, orderId } });
  if (!item) throw new DomainError("Item tidak ditemukan", 404);
  if (qty <= 0) await prisma.orderItem.delete({ where: { id: itemId } });
  else await prisma.orderItem.update({ where: { id: itemId }, data: { qty: normalizeQty(qty) } });
  return recalcOrder(orderId);
}

export async function sendToKitchen(orderId: string, staffId?: string | null) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, items: { select: { id: true } } },
  });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  assertTransition(order.status as OrderStatus, "QUEUED");
  if (!order.items.length) throw new DomainError("Tambahkan minimal satu item");

  const updated = await recalcOrder(orderId);
  const sent = await prisma.order.update({
    where: { id: orderId },
    data: { status: "QUEUED", sentAt: new Date() },
    select: orderSelect,
  });
  await logAudit({
    staffId,
    action: "order.send",
    entity: "Order",
    entityId: orderId,
    detail: `${updated.code} dikirim ke dapur`,
  });
  return sent;
}

export async function tickItem(itemId: string, ready: boolean) {
  const item = await prisma.orderItem.findUnique({
    where: { id: itemId },
    select: { id: true, orderId: true },
  });
  if (!item) throw new DomainError("Item tidak ditemukan", 404);

  const order = await prisma.order.findUnique({
    where: { id: item.orderId },
    select: { status: true },
  });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  if (order.status !== "QUEUED" && order.status !== "PREPARING") {
    throw new DomainError("Pesanan ini tidak sedang dikerjakan dapur", 409);
  }

  await prisma.orderItem.update({
    where: { id: itemId },
    data: { status: ready ? "READY" : "QUEUED" },
  });
  const items = await prisma.orderItem.findMany({
    where: { orderId: item.orderId },
    select: { status: true },
  });
  const next = statusAfterTick(order.status as OrderStatus, items.every((row) => row.status === "READY"));
  if (next !== order.status) {
    await prisma.order.update({ where: { id: item.orderId }, data: { status: next } });
  }
  return { orderId: item.orderId, status: next };
}

export async function markServed(orderId: string, staffId?: string | null) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  assertTransition(order.status as OrderStatus, "SERVED");
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: "SERVED" },
    select: orderSelect,
  });
  await logAudit({ staffId, action: "order.serve", entity: "Order", entityId: orderId, detail: updated.code });
  return updated;
}

export async function applyDiscount(
  orderId: string,
  input: DiscountInput & { reason?: string | null },
  actor: { staffId: string; role: string },
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, gross: true, code: true },
  });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  if (order.status === "PAID" || order.status === "VOID") {
    throw new DomainError("Pesanan lunas atau void tidak bisa didiskon", 409);
  }

  const type = input.type ?? "NONE";
  const value = Math.max(0, Math.trunc(Number(input.value) || 0));
  const reason = (input.reason ?? "").trim();
  if (type !== "NONE") {
    if (reason.length < 3) throw new DomainError("Alasan diskon wajib diisi");
    const percent = type === "PERCENT" ? Math.min(100, value) : Math.round((value / Math.max(1, order.gross)) * 100);
    if (percent > 30 && actor.role !== "OWNER") {
      throw new DomainError("Diskon di atas 30% butuh persetujuan Pemilik", 403);
    }
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      discountType: type,
      discountValue: value,
      discountReason: type === "NONE" ? null : reason.slice(0, MAX_NOTE),
    },
    select: { id: true },
  });
  const recalculated = await recalcOrder(updated.id);
  await logAudit({
    staffId: actor.staffId,
    action: "order.discount",
    entity: "Order",
    entityId: orderId,
    detail: `${type} ${value} (${reason})`,
  });
  return recalculated;
}

export async function takePayment(input: {
  orderId: string;
  method: PaymentMethod;
  amount: number;
  staffId: string;
  shiftId?: string | null;
}) {
  const tendered = Math.trunc(Number(input.amount));
  if (!Number.isFinite(tendered) || tendered < 0) throw new DomainError("Nominal pembayaran tidak valid");

  return prisma.$transaction(async (tx) => {
    // Lock the row so two tills cannot settle (or overpay) the same bill at once.
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${input.orderId} FOR UPDATE`;

    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      select: {
        status: true,
        total: true,
        servicePercent: true,
        taxPercent: true,
        discountType: true,
        discountValue: true,
        items: { select: { priceSnapshot: true, qty: true } },
      },
    });
    if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
    if (!isPayable(order.status as OrderStatus)) {
      throw new DomainError("Pesanan belum siap dibayar atau sudah lunas", 409);
    }
    assertTransition(order.status as OrderStatus, "PAID");

    const totals = computeTotals(
      order.items.map((item) => ({ price: item.priceSnapshot, qty: item.qty })),
      order,
    );
    const paidRows = await tx.payment.aggregate({
      where: { orderId: input.orderId },
      _sum: { amount: true },
    });
    const paid = paidRows._sum.amount ?? 0;
    const due = remaining(totals.total, paid);
    if (due <= 0) {
      // A fully discounted bill (total 0) still has to close, and it moves no cash.
      if (totals.total > 0) throw new DomainError("Pesanan sudah lunas", 409);
      await tx.order.update({
        where: { id: input.orderId },
        data: {
          status: "PAID",
          paidAmount: paid,
          change: 0,
          paidByStaffId: input.staffId,
          paidAt: new Date(),
          ...moneyColumns(totals),
        },
      });
      await logAudit(
        {
          staffId: input.staffId,
          action: "order.comp",
          entity: "Order",
          entityId: input.orderId,
          detail: `tagihan nol, dibayar ${paid}`,
        },
        tx,
      );
      return tx.order.findUnique({ where: { id: input.orderId }, select: orderSelect });
    }
    if (tendered <= 0) throw new DomainError("Nominal pembayaran tidak valid");
    if (input.method === "QRIS" && tendered > due) {
      throw new DomainError("Nominal QRIS melebihi sisa tagihan");
    }

    const applied = Math.min(due, tendered);
    const change = computeChange(due, tendered);
    const settles = applied >= due;

    await tx.payment.create({
      data: {
        orderId: input.orderId,
        method: input.method,
        amount: applied,
        change,
        staffId: input.staffId,
        shiftId: input.shiftId ?? null,
      },
    });

    if (settles) {
      await tx.order.update({
        where: { id: input.orderId },
        data: {
          status: "PAID",
          paymentMethod: input.method,
          paidAmount: paid + applied,
          change,
          paidByStaffId: input.staffId,
          paidAt: new Date(),
          ...moneyColumns(totals),
        },
      });
    }

    await logAudit(
      {
        staffId: input.staffId,
        action: settles ? "order.pay" : "order.partial-pay",
        entity: "Order",
        entityId: input.orderId,
        detail: `${input.method} ${applied}${settles ? " lunas" : ` sisa ${due - applied}`}`,
      },
      tx,
    );
    return tx.order.findUnique({ where: { id: input.orderId }, select: orderSelect });
  });
}

export async function voidOrder(orderId: string, reason: string, staffId?: string | null) {
  const clean = reason.trim();
  if (clean.length < 3) throw new DomainError("Alasan void minimal 3 karakter");
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  if (!isVoidable(order.status as OrderStatus)) throw new DomainError("Pesanan lunas tidak bisa di-void", 409);
  assertTransition(order.status as OrderStatus, "VOID");

  const result = await prisma.order.updateMany({
    where: { id: orderId, status: { in: ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED"] } },
    data: {
      status: "VOID",
      voidReason: clean.slice(0, MAX_NOTE),
      voidByStaffId: staffId ?? null,
      voidedAt: new Date(),
    },
  });
  if (result.count === 0) throw new DomainError("Pesanan sudah lunas atau void", 409);
  await logAudit({ staffId, action: "order.void", entity: "Order", entityId: orderId, detail: clean });
  return getOrder(orderId);
}

export async function moveOrder(orderId: string, tableId: string, staffId?: string | null) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, type: true, code: true },
  });
  if (!order) throw new DomainError("Pesanan tidak ditemukan", 404);
  if (order.type !== "DINE_IN") throw new DomainError("Hanya pesanan dine-in yang bisa pindah meja");
  if (order.status === "PAID" || order.status === "VOID") {
    throw new DomainError("Pesanan lunas atau void tidak bisa dipindah", 409);
  }
  const table = await prisma.tableResto.findUnique({ where: { id: tableId }, select: { code: true } });
  if (!table) throw new DomainError("Meja tidak ditemukan", 404);

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { tableId },
    select: orderSelect,
  });
  await logAudit({
    staffId,
    action: "order.move",
    entity: "Order",
    entityId: orderId,
    detail: `${order.code} ke ${table.code}`,
  });
  return updated;
}

export async function mergeOrders(sourceId: string, targetId: string, staffId?: string | null) {
  if (sourceId === targetId) throw new DomainError("Pesanan tidak bisa digabung dengan dirinya sendiri");
  const [source, target] = await Promise.all([getOrder(sourceId), getOrder(targetId)]);
  if (!source || !target) throw new DomainError("Pesanan tidak ditemukan", 404);
  for (const order of [source, target]) {
    if (order.status === "PAID" || order.status === "VOID") {
      throw new DomainError("Pesanan lunas atau void tidak bisa digabung", 409);
    }
  }
  if (source.type !== target.type) throw new DomainError("Hanya pesanan dengan tipe sama bisa digabung");

  return prisma.$transaction(async (tx) => {
    await tx.orderItem.updateMany({ where: { orderId: sourceId }, data: { orderId: targetId } });
    const voided = await tx.order.updateMany({
      where: { id: sourceId, status: { in: ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED"] } },
      data: { status: "VOID", voidReason: `Digabung ke ${target.code}` },
    });
    if (voided.count === 0) throw new DomainError("Pesanan sumber sudah berubah, coba lagi", 409);
    await logAudit(
      {
        staffId,
        action: "order.merge",
        entity: "Order",
        entityId: targetId,
        detail: `${source.code} → ${target.code}`,
      },
      tx,
    );
    return tx.order.findUnique({ where: { id: targetId }, select: orderSelect });
  }).then((merged) => (merged ? recalcOrder(targetId) : merged));
}

export async function getGuestOrder(qrToken: string, orderId: string) {
  const table = await prisma.tableResto.findUnique({ where: { qrToken }, select: { id: true } });
  if (!table) return null;
  return prisma.order.findFirst({
    where: { id: orderId, tableId: table.id },
    select: {
      id: true,
      code: true,
      status: true,
      total: true,
      createdAt: true,
      table: { select: { code: true } },
      items: { select: { nameSnapshot: true, optionName: true, qty: true, status: true, note: true } },
    },
  });
}

export { jakartaDayRange };
