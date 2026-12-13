"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { errorMessage } from "@/lib/errors";
import {
  addItems,
  applyDiscount,
  createOrder,
  markServed,
  mergeOrders,
  moveOrder,
  sendToKitchen,
  setItemQty,
  takePayment,
  tickItem,
  voidOrder,
  type NewOrderItem,
} from "@/lib/orders";
import { getOpenShift } from "@/lib/shifts";
import type { ActionState } from "@/app/actions/types";

const CASHIER = ["CASHIER", "OWNER"] as const;
const KITCHEN = ["KITCHEN", "CASHIER", "OWNER"] as const;

const ORDER_PATHS = ["/pos", "/pos/tables", "/kitchen", "/pos/report", "/admin/report"];

function revalidateOrders() {
  for (const path of ORDER_PATHS) revalidatePath(path);
}

function parseItems(raw: FormDataEntryValue | null): NewOrderItem[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => row as Record<string, unknown>)
      .filter((row) => typeof row.menuItemId === "string")
      .map((row) => ({
        menuItemId: String(row.menuItemId),
        qty: Number(row.qty) || 0,
        note: typeof row.note === "string" ? row.note : null,
        optionId: typeof row.optionId === "string" ? row.optionId : null,
      }));
  } catch {
    return [];
  }
}

export async function createOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  let orderId: string;
  try {
    const order = await createOrder({
      tableId: (formData.get("tableId") as string) || null,
      type: (formData.get("type") as "DINE_IN" | "TAKEAWAY" | "DELIVERY") || "TAKEAWAY",
      source: "CASHIER",
      customerName: formData.get("customerName") as string,
      customerPhone: formData.get("customerPhone") as string,
      deliveryAddress: formData.get("deliveryAddress") as string,
      note: formData.get("note") as string,
      createdByStaffId: session.staffId,
      items: parseItems(formData.get("items")),
    });
    orderId = order.id;
    revalidateOrders();
  } catch (error) {
    return { error: errorMessage(error) };
  }
  // redirect() throws, so it must stay outside the catch or it becomes an error message.
  redirect(`/pos/order/${orderId}`);
}

export async function sendOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  const orderId = String(formData.get("orderId") ?? "");
  let printedId: string;
  try {
    const order = await sendToKitchen(orderId, session.staffId);
    printedId = order.id;
    revalidateOrders();
  } catch (error) {
    return { error: errorMessage(error) };
  }
  redirect(`/print/kitchen/${printedId}`);
}

export async function tickItemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff(KITCHEN);
  try {
    await tickItem(String(formData.get("itemId") ?? ""), formData.get("ready") === "1");
    revalidateOrders();
    return { success: "ok" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function serveOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  try {
    await markServed(String(formData.get("orderId") ?? ""), session.staffId);
    revalidateOrders();
    return { success: "Pesanan disajikan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function voidOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  try {
    await voidOrder(
      String(formData.get("orderId") ?? ""),
      String(formData.get("reason") ?? ""),
      session.staffId,
    );
    revalidateOrders();
    return { success: "Pesanan di-void" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function discountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  try {
    await applyDiscount(
      String(formData.get("orderId") ?? ""),
      {
        type: (formData.get("type") as "NONE" | "PERCENT" | "AMOUNT") || "NONE",
        value: Number(formData.get("value")) || 0,
        reason: String(formData.get("reason") ?? ""),
      },
      { staffId: session.staffId, role: session.role },
    );
    revalidateOrders();
    return { success: "Diskon disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function setQtyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff(CASHIER);
  try {
    await setItemQty(
      String(formData.get("orderId") ?? ""),
      String(formData.get("itemId") ?? ""),
      Number(formData.get("qty")) || 0,
    );
    revalidateOrders();
    revalidatePath(`/pos/order/${formData.get("orderId")}`);
    return { success: "ok" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function addItemsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff(CASHIER);
  try {
    await addItems(String(formData.get("orderId") ?? ""), parseItems(formData.get("items")));
    revalidateOrders();
    return { success: "Item ditambahkan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function paymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  const orderId = String(formData.get("orderId") ?? "");
  try {
    const shift = await getOpenShift(session.staffId);
    await takePayment({
      orderId,
      method: (formData.get("method") as "CASH" | "QRIS") || "CASH",
      amount: Number(formData.get("amount")) || 0,
      staffId: session.staffId,
      shiftId: shift?.id ?? null,
    });
    revalidateOrders();
    revalidatePath(`/pos/order/${orderId}`);
    return { success: "Pembayaran diterima" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function moveOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  try {
    await moveOrder(
      String(formData.get("orderId") ?? ""),
      String(formData.get("tableId") ?? ""),
      session.staffId,
    );
    revalidateOrders();
    return { success: "Meja dipindah" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function mergeOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff(CASHIER);
  try {
    await mergeOrders(
      String(formData.get("sourceId") ?? ""),
      String(formData.get("targetId") ?? ""),
      session.staffId,
    );
    revalidateOrders();
    return { success: "Pesanan digabung" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

