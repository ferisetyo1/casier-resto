import { prisma } from "@/lib/db";
import { hashPin } from "@/lib/session";
import { DomainError } from "@/lib/errors";
import { logAudit } from "@/lib/audit";
import type { StaffRole } from "@/generated/prisma/enums";

export async function listStaff() {
  return prisma.staff.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: { id: true, name: true, role: true, active: true, createdAt: true },
  });
}

export async function createStaff(input: {
  name: string;
  role: StaffRole;
  pin: string;
}) {
  const name = input.name.trim();
  if (!name) throw new DomainError("Nama wajib diisi");
  if (!/^\d{4,6}$/.test(input.pin)) throw new DomainError("PIN harus 4–6 digit");
  const exists = await prisma.staff.findFirst({ where: { name } });
  if (exists) throw new DomainError("Nama staf sudah dipakai");
  const { pinHash, pinSalt } = hashPin(input.pin);
  return prisma.staff.create({ data: { name: name.slice(0, 60), role: input.role, pinHash, pinSalt } });
}

export async function updateStaff(input: {
  id: string;
  name?: string;
  role?: StaffRole;
  pin?: string;
  active?: boolean;
  actorId: string;
}) {
  const data: Record<string, unknown> = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) throw new DomainError("Nama wajib diisi");
    data.name = name.slice(0, 60);
  }
  if (input.role) data.role = input.role;
  if (input.active !== undefined) data.active = input.active;
  if (input.pin) {
    if (!/^\d{4,6}$/.test(input.pin)) throw new DomainError("PIN harus 4–6 digit");
    const { pinHash, pinSalt } = hashPin(input.pin);
    data.pinHash = pinHash;
    data.pinSalt = pinSalt;
  }
  const updated = await prisma.staff.update({ where: { id: input.id }, data });
  await logAudit({
    staffId: input.actorId,
    action: "staff.update",
    entity: "Staff",
    entityId: input.id,
    detail: [input.role, input.active === undefined ? null : input.active ? "aktif" : "nonaktif", input.pin ? "PIN diubah" : null]
      .filter(Boolean)
      .join(" "),
  });
  return updated;
}

export async function listLoginStaff() {
  return prisma.staff.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, role: true },
  });
}
