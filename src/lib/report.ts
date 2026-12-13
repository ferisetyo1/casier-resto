import { prisma } from "@/lib/db";
import { jakartaDayRange } from "@/lib/order-code";
import { shiftVariances } from "@/lib/shifts";

export type DailyReport = {
  dayKey: string;
  paidOrders: number;
  gross: number;
  discount: number;
  service: number;
  tax: number;
  revenue: number;
  byMethod: { method: "CASH" | "QRIS"; count: number; amount: number }[];
  voided: { code: string; reason: string | null; total: number; at: Date }[];
  topItems: { name: string; qty: number }[];
  openOrders: number;
  shifts: Awaited<ReturnType<typeof shiftVariances>>;
};

export async function getDailyReport(now = new Date()): Promise<DailyReport> {
  const { start, end } = jakartaDayRange(now);
  const range = { gte: start, lt: end };

  const [paid, voids, topItems, openOrders, shifts] = await Promise.all([
    prisma.order.findMany({
      where: { status: "PAID", paidAt: range },
      select: {
        total: true,
        gross: true,
        discountAmount: true,
        service: true,
        tax: true,
        paymentMethod: true,
      },
    }),
    prisma.order.findMany({
      where: { status: "VOID", updatedAt: range },
      select: { code: true, voidReason: true, total: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
    prisma.orderItem.groupBy({
      by: ["nameSnapshot"],
      where: { order: { status: "PAID", paidAt: range } },
      _sum: { qty: true },
      orderBy: { _sum: { qty: "desc" } },
      take: 5,
    }),
    prisma.order.count({ where: { status: { in: ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED"] } } }),
    shiftVariances(range),
  ]);

  const sum = (pick: (row: (typeof paid)[number]) => number) =>
    paid.reduce((total, row) => total + pick(row), 0);

  const byMethod = (["CASH", "QRIS"] as const).map((method) => {
    const rows = paid.filter((row) => row.paymentMethod === method);
    return {
      method,
      count: rows.length,
      amount: rows.reduce((total, row) => total + row.total, 0),
    };
  });

  return {
    dayKey: new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now),
    paidOrders: paid.length,
    gross: sum((row) => row.gross),
    discount: sum((row) => row.discountAmount),
    service: sum((row) => row.service),
    tax: sum((row) => row.tax),
    revenue: sum((row) => row.total),
    byMethod,
    voided: voids.map((row) => ({
      code: row.code,
      reason: row.voidReason,
      total: row.total,
      at: row.updatedAt,
    })),
    topItems: topItems.map((row) => ({ name: row.nameSnapshot, qty: row._sum.qty ?? 0 })),
    openOrders,
    shifts,
  };
}
