import { prisma } from "@/lib/db";
import { DomainError } from "@/lib/errors";
import { logAudit } from "@/lib/audit";

export async function getOpenShift(staffId: string) {
  return prisma.shift.findFirst({
    where: { staffId, closedAt: null },
    orderBy: { openedAt: "desc" },
    select: {
      id: true,
      openingCash: true,
      openedAt: true,
      payments: { select: { amount: true, change: true, method: true } },
    },
  });
}

export async function openShift(staffId: string, openingCash: number) {
  const existing = await getOpenShift(staffId);
  if (existing) throw new DomainError("Shift masih terbuka", 409);
  const cash = Math.max(0, Math.trunc(Number(openingCash) || 0));
  const shift = await prisma.shift.create({ data: { staffId, openingCash: cash } });
  await logAudit({
    staffId,
    action: "shift.open",
    entity: "Shift",
    entityId: shift.id,
    detail: `modal awal ${cash}`,
  });
  return shift;
}

export function expectedCash(
  openingCash: number,
  payments: readonly { method: string; amount: number; change: number }[],
): number {
  return payments.reduce(
    (sum, payment) =>
      payment.method === "CASH" ? sum + payment.amount - (payment.change ?? 0) : sum,
    openingCash,
  );
}

export async function closeShift(staffId: string, countedCash: number) {
  const shift = await prisma.shift.findFirst({
    where: { staffId, closedAt: null },
    orderBy: { openedAt: "desc" },
    include: { payments: { select: { method: true, amount: true, change: true } } },
  });
  if (!shift) throw new DomainError("Tidak ada shift terbuka", 409);

  const expected = expectedCash(shift.openingCash, shift.payments);
  const counted = Math.max(0, Math.trunc(Number(countedCash) || 0));
  const closed = await prisma.shift.update({
    where: { id: shift.id },
    data: {
      closingCash: counted,
      expectedCash: expected,
      difference: counted - expected,
      closedAt: new Date(),
    },
  });
  await logAudit({
    staffId,
    action: "shift.close",
    entity: "Shift",
    entityId: shift.id,
    detail: `diharapkan ${expected}, dihitung ${counted}, selisih ${counted - expected}`,
  });
  return closed;
}

export async function shiftVariances(dayRange: { gte: Date; lt: Date }) {
  return prisma.shift.findMany({
    where: { closedAt: dayRange },
    orderBy: { closedAt: "desc" },
    take: 20,
    select: {
      id: true,
      staffId: true,
      openingCash: true,
      expectedCash: true,
      closingCash: true,
      difference: true,
      closedAt: true,
    },
  });
}
