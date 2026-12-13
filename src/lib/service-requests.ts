import { prisma } from "@/lib/db";
import { DomainError } from "@/lib/errors";
import type { ServiceRequestType } from "@/generated/prisma/enums";

const recent = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 3;

function enforceRate(tableId: string) {
  const now = Date.now();
  const hits = (recent.get(tableId) ?? []).filter((at) => now - at < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    throw new DomainError("Terlalu banyak permintaan, coba lagi sebentar", 429);
  }
  hits.push(now);
  recent.set(tableId, hits);
}

export async function createServiceRequest(tableId: string, type: ServiceRequestType) {
  enforceRate(tableId);
  const existing = await prisma.serviceRequest.findFirst({
    where: { tableId, type, status: "OPEN" },
  });
  if (existing) return existing;
  return prisma.serviceRequest.create({ data: { tableId, type } });
}

export async function listOpenServiceRequests() {
  const rows = await prisma.serviceRequest.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { id: true, type: true, createdAt: true, tableId: true },
  });
  const tables = await prisma.tableResto.findMany({
    where: { id: { in: rows.map((row) => row.tableId) } },
    select: { id: true, code: true },
  });
  const codes = new Map(tables.map((table) => [table.id, table.code]));
  return rows.map((row) => ({ ...row, tableCode: codes.get(row.tableId) ?? "—" }));
}

export async function tablesWithRequests(tableIds: string[]) {
  if (!tableIds.length) return new Map<string, { call: boolean; bill: boolean }>();
  const rows = await prisma.serviceRequest.findMany({
    where: { tableId: { in: tableIds }, status: "OPEN" },
    select: { tableId: true, type: true },
  });
  const map = new Map<string, { call: boolean; bill: boolean }>();
  for (const row of rows) {
    const entry = map.get(row.tableId) ?? { call: false, bill: false };
    if (row.type === "CALL") entry.call = true;
    else entry.bill = true;
    map.set(row.tableId, entry);
  }
  return map;
}

export async function resolveServiceRequest(id: string) {
  const result = await prisma.serviceRequest.updateMany({
    where: { id, status: "OPEN" },
    data: { status: "DONE", resolvedAt: new Date() },
  });
  if (result.count === 0) throw new DomainError("Permintaan sudah ditangani", 409);
}
