# 0001 — Prisma Postgres provisioned through the Vercel Marketplace

**Status:** accepted · 2026-12-13

## Context

The app needs a relational database for orders and order items, deployed on
Vercel serverless functions where the filesystem is ephemeral. Orders require
transactional multi-table writes (order + items + totals) and a unique code per
day.

## Decision

Use **Prisma ORM** with **Prisma Postgres** installed as a Vercel Marketplace
integration (`vercel install prisma`), so the connection string and pooling are
provisioned and injected as environment variables, and billing is unified.

## Consequences

- One ORM across local dev and production; `prisma db push` for the greenfield
  schema and `prisma generate` in `postinstall`.
- Serverless-safe pooling is the provider's job; no manual connection pooler.
- Vendor coupling to Prisma's client. Because all SQL access goes through
  `src/lib/*`, swapping to plain `pg` or another Postgres host is contained.
- Rejected: Supabase (requires a browser OAuth handshake to provision),
  Turso/SQLite (weaker multi-row transaction story for the order write path),
  Vercel KV (not relational).
