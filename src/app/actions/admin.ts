"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/session";
import { errorMessage } from "@/lib/errors";
import {
  createCategory,
  createTable,
  deleteMenuOption,
  regenerateTableToken,
  saveCategoryStation,
  saveMenuItem,
  saveMenuOption,
  toggleMenuItem,
} from "@/lib/menu";
import { saveSettings } from "@/lib/settings";
import { removeMenuItemPhoto, saveMenuItemPhoto } from "@/lib/menu-images";
import { createStaff, updateStaff } from "@/lib/staff";
import { logAudit } from "@/lib/audit";
import { getSettings } from "@/lib/settings";
import type { Station, StaffRole } from "@/generated/prisma/enums";
import type { ActionState } from "@/app/actions/types";

const OWNER = ["OWNER"] as const;

function revalidateAdmin() {
  for (const path of ["/admin", "/admin/menu", "/pos", "/pos/new", "/admin/report"]) {
    revalidatePath(path);
  }
}

export async function createCategoryAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const category = await createCategory(
      String(fd.get("name") ?? ""),
      (fd.get("station") as Station) || "KITCHEN",
    );
    await logAudit({ staffId: session.staffId, action: "menu.category.create", entity: "Category", entityId: category.id });
    revalidateAdmin();
    return { success: "Kategori dibuat" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function setStationAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(OWNER);
  try {
    await saveCategoryStation(String(fd.get("categoryId") ?? ""), (fd.get("station") as Station) || "KITCHEN");
    revalidateAdmin();
    return { success: "Stasiun disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function saveMenuItemAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const item = await saveMenuItem({
      id: (fd.get("id") as string) || undefined,
      categoryId: String(fd.get("categoryId") ?? ""),
      name: String(fd.get("name") ?? ""),
      price: Number(fd.get("price")) || 0,
      description: String(fd.get("description") ?? ""),
      available: fd.get("available") !== "off",
    });
    await logAudit({ staffId: session.staffId, action: "menu.item.save", entity: "MenuItem", entityId: item.id, detail: `${item.name} ${item.price}` });
    revalidateAdmin();
    return { success: "Menu disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function toggleMenuItemAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const updated = await toggleMenuItem(String(fd.get("id") ?? ""), fd.get("available") === "1");
    await logAudit({ staffId: session.staffId, action: "menu.item.availability", entity: "MenuItem", entityId: updated.id, detail: updated.name });
    revalidateAdmin();
    return { success: "Ketersediaan diperbarui" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function saveMenuItemPhotoAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const itemId = String(fd.get("id") ?? "");
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) return { error: "Pilih foto dulu." };
    await saveMenuItemPhoto({ itemId, file });
    await logAudit({ staffId: session.staffId, action: "menu.item.photo", entity: "MenuItem", entityId: itemId });
    revalidateAdmin();
    return { success: "Foto menu disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function removeMenuItemPhotoAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const itemId = String(fd.get("id") ?? "");
    await removeMenuItemPhoto(itemId);
    await logAudit({ staffId: session.staffId, action: "menu.item.photo.remove", entity: "MenuItem", entityId: itemId });
    revalidateAdmin();
    return { success: "Foto dihapus" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function saveOptionAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(OWNER);
  try {
    await saveMenuOption({
      id: (fd.get("id") as string) || undefined,
      menuItemId: String(fd.get("menuItemId") ?? ""),
      name: String(fd.get("name") ?? ""),
      priceDelta: Number(fd.get("priceDelta")) || 0,
    });
    revalidateAdmin();
    return { success: "Opsi disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteOptionAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(OWNER);
  try {
    await deleteMenuOption(String(fd.get("id") ?? ""));
    revalidateAdmin();
    return { success: "Opsi dihapus" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function createTableAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const table = await createTable({
      code: String(fd.get("code") ?? ""),
      seats: Number(fd.get("seats")) || 4,
    });
    await logAudit({ staffId: session.staffId, action: "table.create", entity: "TableResto", entityId: table.id, detail: table.code });
    revalidateAdmin();
    return { success: "Meja dibuat" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function regenerateQrAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const table = await regenerateTableToken(String(fd.get("id") ?? ""));
    await logAudit({ staffId: session.staffId, action: "table.qr.regenerate", entity: "TableResto", entityId: table.id, detail: table.code });
    revalidateAdmin();
    return { success: "QR dibuat ulang" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function saveSettingsAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    await saveSettings({
      restaurantName: String(fd.get("restaurantName") ?? ""),
      address: String(fd.get("address") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      servicePercent: Number(fd.get("servicePercent")) || 0,
      taxPercent: Number(fd.get("taxPercent")) || 0,
    });
    const current = await getSettings();
    await logAudit({ staffId: session.staffId, action: "settings.update", entity: "Settings", entityId: "1", detail: current.restaurantName });
    revalidateAdmin();
    return { success: "Pengaturan disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function saveStaffAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireStaff(OWNER);
  try {
    const id = (fd.get("id") as string) || "";
    if (id) {
      await updateStaff({
        id,
        name: String(fd.get("name") ?? ""),
        role: fd.get("role") as StaffRole,
        pin: String(fd.get("pin") ?? "") || undefined,
        active: fd.get("active") === "1",
        actorId: session.staffId,
      });
    } else {
      const created = await createStaff({
        name: String(fd.get("name") ?? ""),
        role: (fd.get("role") as StaffRole) || "CASHIER",
        pin: String(fd.get("pin") ?? ""),
      });
      await logAudit({ staffId: session.staffId, action: "staff.create", entity: "Staff", entityId: created.id, detail: created.name });
    }
    revalidateAdmin();
    return { success: "Staf disimpan" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
