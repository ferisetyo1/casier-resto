import { del, put } from "@vercel/blob";
import { prisma } from "@/lib/db";
import { DomainError } from "@/lib/errors";
import { MAX_PHOTO_BYTES, checkPhoto, isPublicBlobUrl, photoPath } from "@/lib/photo";

const SIZE_MESSAGE = `Foto maksimal ${MAX_PHOTO_BYTES / 1024 / 1024} MB.`;
const TYPE_MESSAGE = "Format harus JPG, PNG, atau WebP.";

async function dropPhoto(url: string | null): Promise<void> {
  if (!isPublicBlobUrl(url)) return;
  // ponytail: a stale object only costs storage; a failed delete must not undo the menu row.
  await del(url).catch((error: unknown) => {
    console.warn("menu photo delete failed", { url, error });
  });
}

export async function saveMenuItemPhoto(input: { itemId: string; file: File }): Promise<string> {
  const item = await prisma.menuItem.findUnique({
    where: { id: input.itemId },
    select: { id: true, imageUrl: true },
  });
  if (!item) throw new DomainError("Menu tidak ditemukan", 404);

  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const check = checkPhoto(bytes, input.file.type);
  if (!check.ok) throw new DomainError(check.reason === "size" ? SIZE_MESSAGE : TYPE_MESSAGE);

  let url: string;
  try {
    const uploaded = await put(photoPath(item.id, check.ext), input.file, {
      access: "public",
      contentType: `image/${check.kind}`,
      addRandomSuffix: false,
    });
    url = uploaded.url;
  } catch (error) {
    console.error("menu photo upload failed", { itemId: item.id, error });
    throw new DomainError("Penyimpanan foto belum siap. Coba lagi.");
  }

  await prisma.menuItem.update({ where: { id: item.id }, data: { imageUrl: url } });
  await dropPhoto(item.imageUrl);
  return url;
}

export async function removeMenuItemPhoto(itemId: string): Promise<void> {
  const item = await prisma.menuItem.findUnique({
    where: { id: itemId },
    select: { id: true, imageUrl: true },
  });
  if (!item) throw new DomainError("Menu tidak ditemukan", 404);
  if (!item.imageUrl) return;
  await prisma.menuItem.update({ where: { id: item.id }, data: { imageUrl: null } });
  await dropPhoto(item.imageUrl);
}
