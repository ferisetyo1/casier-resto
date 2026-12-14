# 02 — Owner upload UI

Status: done
Spec: stories 63–65
Architecture: A2, A7

## Scope

- `saveMenuItemPhotoAction` / `removeMenuItemPhotoAction` in `src/app/actions/admin.ts`, `OWNER` only, `logAudit` (`menu.item.photo`, `menu.item.photo.remove`).
- `next.config.ts`: `experimental.serverActions.bodySizeLimit: "5mb"` so a 4 MB photo is not rejected by the 1 MB default.
- `/admin/menu` row: 72×96 thumbnail (or "Tanpa foto" placeholder), file input with `accept="image/jpeg,image/png,image/webp"`, `Ganti foto` / `Hapus foto`.

## Acceptance

- [x] Upload errors render inline under the input (`errorMessage` → `ActionForm`).
- [x] Server validates bytes, not the filename; client `accept` is convenience only.
- [x] Replacing a photo deletes the previous blob; a failed delete is logged and does not fail the upload.
