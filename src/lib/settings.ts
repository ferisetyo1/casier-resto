import { prisma } from "@/lib/db";

export type RestaurantSettings = {
  restaurantName: string;
  address: string;
  phone: string;
  servicePercent: number;
  taxPercent: number;
};

export const DEFAULT_SETTINGS: RestaurantSettings = {
  restaurantName: "Kasir Resto",
  address: "",
  phone: "",
  servicePercent: 0,
  taxPercent: 0,
};

export async function getSettings(): Promise<RestaurantSettings> {
  const row = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!row) return DEFAULT_SETTINGS;
  return {
    restaurantName: row.restaurantName,
    address: row.address,
    phone: row.phone,
    servicePercent: row.servicePercent,
    taxPercent: row.taxPercent,
  };
}

export async function saveSettings(input: RestaurantSettings): Promise<RestaurantSettings> {
  const percent = (value: number) => Math.min(100, Math.max(0, Number(value) || 0));
  const data = {
    restaurantName: input.restaurantName.trim().slice(0, 80) || DEFAULT_SETTINGS.restaurantName,
    address: input.address.trim().slice(0, 200),
    phone: input.phone.trim().slice(0, 40),
    servicePercent: percent(input.servicePercent),
    taxPercent: percent(input.taxPercent),
  };
  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1, ...data },
    update: data,
  });
  return data;
}
