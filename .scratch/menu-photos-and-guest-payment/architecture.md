# Architecture: menu photos (v1.1.0, slice 1)

**Status:** ready-for-agent · 2026-12-14
**Consumes:** `spec.md` (stories 63–68), `design.md`
**Scope of this slice:** photos only. Guest online payment (stories 69–80) is deferred to the next slice and keeps the `PaymentIntent` design in `spec.md` unchanged.

## Decisions

| # | Decision | Why | Reversible? |
| --- | --- | --- | --- |
| A1 | `MenuItem.imageUrl String?` stores the public Blob URL; `null` = no photo. No `Photo` table, no ordering, no captions. | One photo per item is the whole requirement. | Yes (add table later) |
| A2 | Upload stays a **Server Action** as `spec.md` says (`saveMenuItemPhotoAction` / `removeMenuItemPhotoAction`), but `next.config.ts` sets `experimental.serverActions.bodySizeLimit: "5mb"` because the 1 MB default is below the 4 MB photo cap. | No new route, no redirect/`searchParams` plumbing: the existing `ActionForm` already renders `error`/`success`, and `revalidatePath` comes for free. The Vercel request-body cap (4.5 MB) still applies to both paths, so a route handler would buy nothing. | Yes |
| A3 | Vercel Blob, public store `casier-resto-menu` (sin1), connected with OIDC (`BLOB_STORE_ID`, no static token). Path `menu/<itemId>-<8 rand>.<ext>`. | Objects are public menu photos, not private documents. OIDC avoids a long-lived secret in env. | Yes (`del` + re-upload) |
| A4 | `src/lib/menu-images.ts` owns the policy: allowed MIME (`image/jpeg|png|webp`), magic-byte sniff, 4 MB cap, path generation, `isPublicBlobUrl()`. Pure functions, unit-tested. | Upload validation must be testable without network or DB. | — |
| A5 | Old blob deleted **after** the DB row is updated; `del` failures are logged, never fatal. Remove = `imageUrl = null` then delete. | A stale object is cheap; a broken menu row is not. | — |
| A6 | Photos render as plain `<img>` with fixed boxes (`aspect-[4/3] object-cover`), placeholder tile when `null`. No `next.config` `images.remotePatterns`. | Photo failure cannot shift layout, and a broken URL degrades to an empty box, not a crash. Ceiling: no resizing/CDN transform — switch to `next/image` when bandwidth matters. | Yes |
| A7 | Only `OWNER` may upload/remove (`requireStaff(["OWNER"])`), every change writes `logAudit` (`menu.item.photo` / `menu.item.photo.remove`). | Matches existing menu permissions and the audit trail rule. | — |

## Flow

```
/admin/menu (OWNER)
  <ActionForm action={saveMenuItemPhotoAction}>      → requireStaff(OWNER)
    hidden id + file input                          → checkPhoto(bytes, mime)
                                                    → put(`menu/<id>-<8rand>.<ext>`, public)
                                                    → MenuItem.imageUrl = url
                                                    → del(old url)  (best effort)
                                                    → logAudit('menu.item.photo')
                                                    → revalidatePath('/admin/menu','/pos','/pos/new','/admin')
                                                    → { success: "Foto menu disimpan" }
  <ActionForm action={removeMenuItemPhotoAction}>    → imageUrl = null, del(old), logAudit
```

Guest menu (`getMenu`) and POS picker read the same `imageUrl` from `getMenu`; no second query.

## Failure modes

| Case | Behaviour |
| --- | --- |
| Wrong MIME or magic bytes | Action returns `{ error: "Format harus JPG, PNG, atau WebP." }` inline under the file input |
| File > 4 MB | `{ error: "Foto maksimal 4 MB." }` |
| No file selected / empty file | `{ error: "Pilih foto dulu." }` |
| Blob store missing or `put` fails | `{ error: "Penyimpanan foto belum siap. Coba lagi." }`, row untouched |
| Blob delete fails after replace | logged, upload still succeeds |
| Menu item id unknown | `{ error: "Menu tidak ditemukan" }`, no blob written |

## Tests

- `src/lib/menu-images.test.ts` — MIME allowlist, magic-byte sniff (jpeg/png/webp/negative), 4 MB cap, deterministic path shape, `isPublicBlobUrl` accept/reject.
- Manual smoke on the deployment: upload as Pemilik → visible on guest QR menu and POS picker → replace → remove.

## Out of scope

Everything in `spec.md` §Pembayaran tamu, plus photo cropping, multiple photos, and CDN transforms.
