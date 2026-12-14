# 03 — Photos on guest menu and POS picker

Status: done
Spec: stories 66–68
Architecture: A6

## Scope

- `getMenu()` selects `imageUrl`; `MenuCategory` type carries it.
- Guest menu card: full-width `aspect-[4/3]` `object-cover` photo at the top, `loading="lazy"`, `decoding="async"`, empty `alt` (name is adjacent). No photo → utensils placeholder in the same box, so cards keep one shape.
- POS "Tambah item" picker: 40×40 thumbnail before the name when a photo exists (no placeholder — the picker is dense).

## Acceptance

- [x] Guest ordering and cart flow unchanged (no new step, no new tap).
- [x] Photo failure cannot shift layout: fixed box, plain `<img>`, no `next/image` config.
- [x] Deployed smoke: upload as Pemilik → visible on `/<qrToken>` and `/pos` → replace → remove.
