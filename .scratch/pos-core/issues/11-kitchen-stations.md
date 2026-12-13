# 11: Kitchen station routing

**What to build:** Every category is routed to Dapur or Bar, order items snapshot
their station, and the kitchen display can be filtered by station so the bar only
reads drink tickets.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] The owner assigns a station per category; drinks default to Bar, food to Dapur
- [ ] New order items store the station of their category at creation, and changing a category's station later does not rewrite history
- [ ] `/kitchen` has station tabs (Semua, Dapur, Bar) and the queue reflects the selected station without losing the polling refresh
- [ ] The kitchen ticket shows the station of each line and can be printed per station
- [ ] `GET /api/kitchen?station=BAR` returns only bar lines and refuses an unknown station value
