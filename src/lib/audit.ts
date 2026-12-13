import { prisma } from "@/lib/db";

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0] | typeof prisma;

export type AuditInput = {
  staffId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: string | null;
};

/** Append-only: no update or delete path exists, on purpose. */
export async function logAudit(input: AuditInput, tx: Tx = prisma): Promise<void> {
  await tx.auditLog.create({
    data: {
      staffId: input.staffId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      detail: (input.detail ?? "").slice(0, 300) || null,
    },
  });
}

export async function recentAudit(limit = 100) {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(200, Math.max(1, limit)),
  });
}
