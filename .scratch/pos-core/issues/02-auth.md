# 02: Staff login with PIN and role-guarded routing

**What to build:** A staff member opens the app, enters their PIN, and lands on
the surface their role allows. A wrong PIN fails generically; a deactivated
account cannot log in; logging out returns to the login page.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Owner, Kasir, and Dapur seed accounts log in with their PIN and reach `/pos`, `/kitchen`, `/admin` respectively
- [ ] PIN is stored hashed with a per-user salt; plaintext never appears in the database or logs
- [ ] Session cookie is HttpOnly, SameSite=Lax, Secure in production, and expires after 12 hours
- [ ] A Kasir visiting `/admin` or Dapur visiting `/pos` is redirected, and the underlying action also refuses
- [ ] Deactivating a staff row invalidates an existing session on the next request
- [ ] Six wrong PIN attempts in a minute are refused with a generic message
- [ ] Logout clears the cookie and returns to `/login`
