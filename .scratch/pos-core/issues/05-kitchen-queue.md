# 05: Dapur works the live kitchen queue

**What to build:** The kitchen screen lists queued orders oldest first, lets
Dapur tick items ready, and moves the order to `preparing` and then `ready` so
the cashier knows to serve it. New orders appear without a reload.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] `/kitchen` shows queued and preparing orders sorted oldest first, with table, code, item count, and elapsed minutes
- [ ] Ticking an item marks it ready and sets the order to `preparing` on the first tick
- [ ] When every item is ready the order becomes `ready` and leaves the kitchen queue
- [ ] Item notes render prominently (uppercase, semibold) next to the item
- [ ] The queue refreshes every 5 seconds while the tab is visible, and shows a "koneksi terputus" badge when a poll fails
- [ ] Dapur session is required; a Kasir also has read access, a logged-out visitor is redirected
- [ ] `GET /api/kitchen` returns 401 without a session and the current queue with one
