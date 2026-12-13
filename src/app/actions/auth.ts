"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  clearPinAttempts,
  endSession,
  registerPinAttempt,
  startSession,
  verifyPin,
  homeFor,
} from "@/lib/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const staffId = String(formData.get("staffId") ?? "");
  const pin = String(formData.get("pin") ?? "").trim();
  if (!staffId || !pin) return { error: "Pilih nama dan masukkan PIN." };

  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${ip}:${staffId}`;
  const gate = registerPinAttempt(key);
  if (!gate.allowed) {
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${gate.retryInSec} detik.` };
  }

  const staff = await prisma.staff.findUnique({ where: { id: staffId } });
  const ok = staff?.active && verifyPin(pin, staff);
  if (!staff || !ok) return { error: "PIN salah. Coba lagi." };

  clearPinAttempts(key);
  await startSession({ staffId: staff.id, name: staff.name, role: staff.role });
  redirect(homeFor(staff.role));
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/login");
}
