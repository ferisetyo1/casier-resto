# 01: Foundation — schema, tokens, UI primitives, health check

**What to build:** The repo boots with the real database schema applied, Prisma
client available, the design tokens and UI primitives in place, and a `/health`
page that proves the app can read and write. Everything later builds on this.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Prisma schema matches the architecture doc (7 models, 5 enums) and applies cleanly with `prisma db push`
- [ ] `src/lib/db.ts` exports one client singleton that survives dev hot reload
- [ ] Tailwind 4 theme contains the tokens from the design doc; base font, tabular numerals for money
- [ ] `src/components/ui.tsx` provides Button (primary/secondary/ghost/danger, sm/md/lg), Card, StatusPill, Money, Field, EmptyState, Stat
- [ ] `/health` renders DB status and an app version; returns 200 when the DB answers
- [ ] `npm run typecheck`, `npm run lint`, `npm run build` all pass
