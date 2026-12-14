# 01 — Photo storage and validation

Status: done
Spec: stories 63–68 (photo upload, replace, remove, validation)
Architecture: decisions A1, A3, A4, A5

## Scope

- `MenuItem.imageUrl String?` in `prisma/schema.prisma`, pushed to the database.
- Public Vercel Blob store `casier-resto-menu` (sin1), connected to the project with OIDC (`BLOB_STORE_ID`, no static token).
- `src/lib/photo.ts` — pure policy: MIME allowlist, magic-byte sniff, 4 MB cap, `photoPath()`, `isPublicBlobUrl()`.
- `src/lib/menu-images.ts` — `saveMenuItemPhoto()` / `removeMenuItemPhoto()`: validate → `put()` → update row → delete old blob best-effort.

## Acceptance

- [x] `photo.test.ts` covers sniffing, allowlist, cap boundary, path shape, URL trust (6 tests).
- [x] `npm run db:push` applied `imageUrl`.
- [x] `npm run typecheck`, `npm run lint`, `npm run test` (33), `npm run build` green.
