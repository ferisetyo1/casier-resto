# 0002 — Staff PIN auth with a signed session cookie

**Status:** accepted · 2026-12-13

## Context

Restaurant staff share one tablet and one phone. Typing an email and password
with wet hands between tables is the main reason POS logins end up disabled in
this segment. There is no requirement for third-party identity, and the whole
app runs as one tenant.

## Decision

Each staff account has a 4–6 digit PIN hashed with `scrypt` (per-user salt).
Login issues an HS256 JWT (`jose`) in an HttpOnly, SameSite=Lax, Secure cookie
with a 12 h expiry. The session carries `{ staffId, name, role }`; every guarded
page, server action, and route handler re-reads the `Staff` row so deactivation
is immediate. Authorization is a role check (`OWNER` ⊃ `CASHIER` ⊃ `KITCHEN`),
written once in `requireRole`.

## Consequences

- Fast floor login, no per-user email, no external auth cost or vendor.
- PIN entropy is low, so login is rate limited (5 attempts/minute per IP+name,
  in-memory) and failures are indistinguishable. A durable limiter is required
  before public launch — tracked in the architecture doc's open questions.
- No SSO, no MFA, no self-service reset: an owner resets a PIN from `/admin/staff`.
- Rejected: Clerk/Better Auth (adds a vendor and an email flow staff will not
  use), NextAuth credentials provider (same shape as this with more surface).
