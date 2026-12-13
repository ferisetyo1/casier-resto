import type { StaffRole } from "@/generated/prisma/enums";

/** Shared by server pages and client shell — must stay outside any `"use client"` module. */
export function roleLabel(role: StaffRole): string {
  return role === "OWNER" ? "Pemilik" : role === "CASHIER" ? "Kasir" : "Dapur";
}
