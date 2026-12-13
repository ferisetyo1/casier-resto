"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/session";
import { errorMessage } from "@/lib/errors";
import { closeShift, openShift } from "@/lib/shifts";
import { resolveServiceRequest } from "@/lib/service-requests";
import type { ActionState } from "@/app/actions/types";

export async function openShiftAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(["CASHIER", "OWNER"]);
  try {
    await openShift(session.staffId, Number(fd.get("openingCash")) || 0);
    revalidatePath("/pos");
    return { success: "Shift dibuka" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function closeShiftAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(["CASHIER", "OWNER"]);
  try {
    const closed = await closeShift(session.staffId, Number(fd.get("countedCash")) || 0);
    revalidatePath("/pos");
    revalidatePath("/admin/report");
    return {
      success: `Shift ditutup. Selisih ${closed.difference ?? 0}`,
    };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function resolveRequestAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(["CASHIER", "OWNER", "KITCHEN"]);
  try {
    await resolveServiceRequest(String(fd.get("id") ?? ""));
    revalidatePath("/pos");
    revalidatePath("/pos/tables");
    return { success: "Permintaan diselesaikan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
