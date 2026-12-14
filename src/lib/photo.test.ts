import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_PHOTO_BYTES,
  PHOTO_MIME,
  isPublicBlobUrl,
  checkPhoto,
  photoPath,
  sniffPhoto,
} from "./photo.ts";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const WEBP = new Uint8Array([...Buffer.from("RIFF"), 0x24, 0x00, 0x00, 0x00, ...Buffer.from("WEBPVP8 ")]);
const TEXT = new Uint8Array(Buffer.from("bukan gambar"));

test("sniffPhoto reads the container from magic bytes", () => {
  assert.equal(sniffPhoto(JPEG), "jpeg");
  assert.equal(sniffPhoto(PNG), "png");
  assert.equal(sniffPhoto(WEBP), "webp");
  assert.equal(sniffPhoto(TEXT), null);
  assert.equal(sniffPhoto(new Uint8Array([])), null);
});

test("checkPhoto accepts the three allowed types", () => {
  assert.deepEqual(checkPhoto(JPEG, "image/jpeg"), { ok: true, kind: "jpeg", ext: "jpg" });
  assert.deepEqual(checkPhoto(PNG, "image/png"), { ok: true, kind: "png", ext: "png" });
  assert.deepEqual(checkPhoto(WEBP, "image/webp"), { ok: true, kind: "webp", ext: "webp" });
});

test("checkPhoto rejects a disguised file even when the MIME is allowed", () => {
  assert.deepEqual(checkPhoto(TEXT, "image/png"), { ok: false, reason: "type" });
  assert.deepEqual(checkPhoto(PNG, "image/gif"), { ok: false, reason: "type" });
  assert.deepEqual(checkPhoto(PNG, ""), { ok: false, reason: "type" });
});

test("checkPhoto rejects empty and oversized files", () => {
  assert.deepEqual(checkPhoto(new Uint8Array([]), "image/png"), { ok: false, reason: "size" });
  const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
  big.set(JPEG);
  assert.deepEqual(checkPhoto(big, "image/jpeg"), { ok: false, reason: "size" });
  const exact = new Uint8Array(MAX_PHOTO_BYTES);
  exact.set(JPEG);
  assert.equal(checkPhoto(exact, "image/jpeg").ok, true);
});

test("photoPath is unique per upload and keeps the item id", () => {
  const first = photoPath("cmxm123", "jpg");
  const second = photoPath("cmxm123", "jpg");
  assert.match(first, /^menu\/cmxm123-[0-9a-f]{8}\.jpg$/);
  assert.notEqual(first, second);
  assert.equal(PHOTO_MIME.length, 3);
});

test("isPublicBlobUrl only trusts our public store", () => {
  assert.equal(isPublicBlobUrl("https://abc123.public.blob.vercel-storage.com/menu/x.jpg"), true);
  assert.equal(isPublicBlobUrl("https://evil.example.com/menu/x.jpg"), false);
  assert.equal(isPublicBlobUrl("http://abc123.public.blob.vercel-storage.com/menu/x.jpg"), false);
  assert.equal(isPublicBlobUrl(null), false);
  assert.equal(isPublicBlobUrl("not a url"), false);
});
