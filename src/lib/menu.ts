import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { DomainError } from "@/lib/errors";
import type { Station } from "@/generated/prisma/enums";

export type MenuCategory = {
  id: string;
  name: string;
  station: Station;
  items: {
    id: string;
    name: string;
    price: number;
    description: string | null;
    imageUrl: string | null;
    available: boolean;
    options: { id: string; name: string; priceDelta: number }[];
  }[];
};

export async function getMenu(
  options: { onlyAvailable?: boolean; search?: string } = {},
): Promise<MenuCategory[]> {
  const search = options.search?.trim();
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      station: true,
      items: {
        where: {
          ...(options.onlyAvailable ? { available: true } : {}),
          ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          price: true,
          description: true,
          imageUrl: true,
          available: true,
          options: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, name: true, priceDelta: true },
          },
        },
      },
    },
  });
  return search ? categories.filter((category) => category.items.length > 0) : categories;
}

export async function getMenuItem(id: string) {
  return prisma.menuItem.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      price: true,
      available: true,
      options: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, priceDelta: true } },
    },
  });
}

export async function listTables() {
  return prisma.tableResto.findMany({
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      seats: true,
      qrToken: true,
      _count: { select: { orders: true } },
    },
  });
}

export function newQrToken(): string {
  return randomBytes(16).toString("base64url");
}

export async function createCategory(name: string, station: Station = "KITCHEN") {
  const clean = name.trim();
  if (!clean) throw new DomainError("Nama kategori wajib diisi");
  return prisma.category.create({ data: { name: clean.slice(0, 60), station } });
}

export async function saveCategoryStation(id: string, station: Station) {
  return prisma.category.update({ where: { id }, data: { station } });
}

export async function saveMenuItem(input: {
  id?: string;
  categoryId: string;
  name: string;
  price: number;
  description?: string | null;
  available?: boolean;
}) {
  const name = input.name.trim();
  const price = Math.trunc(Number(input.price));
  if (!name) throw new DomainError("Nama menu wajib diisi");
  if (!Number.isFinite(price) || price < 0 || price > 100_000_000) {
    throw new DomainError("Harga tidak valid");
  }
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new DomainError("Kategori tidak ditemukan", 404);

  const data = {
    categoryId: input.categoryId,
    name: name.slice(0, 80),
    price,
    description: (input.description ?? "").trim().slice(0, 200) || null,
    available: input.available ?? true,
  };
  return input.id
    ? prisma.menuItem.update({ where: { id: input.id }, data })
    : prisma.menuItem.create({ data });
}

export async function toggleMenuItem(id: string, available: boolean) {
  return prisma.menuItem.update({ where: { id }, data: { available } });
}

export async function saveMenuOption(input: {
  id?: string;
  menuItemId: string;
  name: string;
  priceDelta?: number;
}) {
  const name = input.name.trim();
  if (!name) throw new DomainError("Nama opsi wajib diisi");
  const priceDelta = Math.trunc(Number(input.priceDelta) || 0);
  if (priceDelta < 0 || priceDelta > 1_000_000) throw new DomainError("Harga opsi tidak valid");
  return input.id
    ? prisma.menuOption.update({ where: { id: input.id }, data: { name, priceDelta } })
    : prisma.menuOption.create({ data: { menuItemId: input.menuItemId, name, priceDelta } });
}

export async function deleteMenuOption(id: string) {
  await prisma.menuOption.delete({ where: { id } });
}

export async function createTable(input: { code: string; seats?: number }) {
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{1,8}$/.test(code)) {
    throw new DomainError("Kode meja 1–8 karakter (huruf, angka, atau -)");
  }
  return prisma.tableResto.create({
    data: {
      code,
      seats: Math.min(30, Math.max(1, Math.trunc(input.seats ?? 4))),
      qrToken: newQrToken(),
    },
  });
}

export async function regenerateTableToken(id: string) {
  return prisma.tableResto.update({ where: { id }, data: { qrToken: newQrToken() } });
}

export async function tableByToken(qrToken: string) {
  return prisma.tableResto.findUnique({
    where: { qrToken },
    select: { id: true, code: true, seats: true },
  });
}
