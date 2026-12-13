import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPin } from "../src/lib/session";
import { newQrToken } from "../src/lib/menu";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL ?? "";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const STAFF = [
  { name: "Pemilik", pin: "1111", role: "OWNER" as const },
  { name: "Kasir Satu", pin: "2222", role: "CASHIER" as const },
  { name: "Dapur Satu", pin: "3333", role: "KITCHEN" as const },
];

const MENU: { category: string; items: [string, number, string][] }[] = [
  {
    category: "Makanan",
    items: [
      ["Nasi Goreng Kampung", 27000, "Telur, ayam, kerupuk"],
      ["Mie Goreng Jawa", 25000, "Ayam, sayur, telur"],
      ["Ayam Bakar Sambal Ijo", 38000, "Nasi, lalapan"],
      ["Sate Ayam 10 Tusuk", 35000, "Bumbu kacang"],
      ["Gado-gado", 24000, "Bumbu kacang, lontong"],
    ],
  },
  {
    category: "Minuman",
    items: [
      ["Es Teh Manis", 8000, ""],
      ["Es Jeruk", 12000, "Jeruk peras segar"],
      ["Kopi Susu Gula Aren", 22000, "Biji lokal"],
      ["Air Mineral", 6000, "600 ml"],
    ],
  },
];

async function main() {
  for (const staff of STAFF) {
    const existing = await prisma.staff.findFirst({ where: { name: staff.name } });
    if (existing) continue;
    const { pinHash, pinSalt } = hashPin(staff.pin);
    await prisma.staff.create({
      data: { name: staff.name, role: staff.role, pinHash, pinSalt },
    });
  }

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!settings) {
    await prisma.settings.create({
      data: {
        id: 1,
        restaurantName: "Warung Rasa",
        address: "Jl. Melati No. 12, Jakarta Selatan",
        phone: "0812-0000-1234",
        servicePercent: 5,
        taxPercent: 11,
      },
    });
  }

  for (const code of ["A1", "A2", "B1", "B2"]) {
    const existing = await prisma.tableResto.findUnique({ where: { code } });
    if (!existing) {
      await prisma.tableResto.create({ data: { code, seats: 4, qrToken: newQrToken() } });
    }
  }

  for (const [index, category] of MENU.entries()) {
    let row = await prisma.category.findFirst({ where: { name: category.category } });
    if (!row) {
      row = await prisma.category.create({
        data: { name: category.category, sortOrder: index },
      });
    }
    for (const [itemIndex, [name, price, description]] of category.items.entries()) {
      const existing = await prisma.menuItem.findFirst({ where: { name, categoryId: row.id } });
      if (existing) continue;
      await prisma.menuItem.create({
        data: {
          categoryId: row.id,
          name,
          price,
          description: description || null,
          sortOrder: itemIndex,
        },
      });
    }
  }

  const counts = {
    staff: await prisma.staff.count(),
    tables: await prisma.tableResto.count(),
    menuItems: await prisma.menuItem.count(),
  };
  console.log("Seed selesai:", counts);
  console.log("PIN demo — Pemilik 1111, Kasir 2222, Dapur 3333");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
