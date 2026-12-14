import { randomBytes } from "node:crypto";

/** Pure policy for menu photos: no DB, no Blob, unit-testable. */

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const PHOTO_MIME = ["image/jpeg", "image/png", "image/webp"] as const;

export type PhotoKind = "jpeg" | "png" | "webp";

const EXT: Record<PhotoKind, string> = { jpeg: "jpg", png: "png", webp: "webp" };

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return bytes.length >= signature.length && signature.every((byte, index) => bytes[index] === byte);
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

/** Container format read from the first bytes; the declared MIME is never trusted alone. */
export function sniffPhoto(bytes: Uint8Array): PhotoKind | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "webp";
  return null;
}

export type PhotoCheck =
  | { ok: true; kind: PhotoKind; ext: string }
  | { ok: false; reason: "size" | "type" };

export function checkPhoto(bytes: Uint8Array, declaredType: string): PhotoCheck {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) {
    return { ok: false, reason: "size" };
  }
  if (!(PHOTO_MIME as readonly string[]).includes(declaredType)) {
    return { ok: false, reason: "type" };
  }
  const kind = sniffPhoto(bytes);
  if (!kind) return { ok: false, reason: "type" };
  return { ok: true, kind, ext: EXT[kind] };
}

export function photoPath(itemId: string, ext: string): string {
  return `menu/${itemId}-${randomBytes(4).toString("hex")}.${ext}`;
}

/** Only our own public Blob store may be deleted from the app. */
export function isPublicBlobUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
