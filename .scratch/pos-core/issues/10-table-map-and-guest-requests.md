# 10: Table map, move table, merge orders, guest service requests

**What to build:** Staff see a live table map, can move an open order to another
table, merge two open orders, and answer "Panggil pelayan"/"Minta bill" requests
raised from the guest page.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] `/pos/tables` shows every table with its state (kosong, order terbuka, siap antar, menunggu bayar) and how long it has been seated
- [ ] A table card opens its active order, or starts one for that table
- [ ] Moving an open order to another table updates the table on the board, kitchen ticket, and receipt
- [ ] Merging two open orders of the same type moves the items, recalculates totals, and voids the source with reason `Digabung ke <code>`
- [ ] Merging into a paid or void order, or moving a paid order, is refused
- [ ] The guest page has "Panggil pelayan" and "Minta bill" buttons; each creates one open request and shows a confirmation
- [ ] Open requests appear on `/pos` and `/pos/tables` and are dismissible by any staff member
- [ ] Guest request creation is limited to 3 per table per minute
