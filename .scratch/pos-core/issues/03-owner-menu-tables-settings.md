# 03: Owner manages menu, tables, and restaurant settings

**What to build:** The owner signs in and can make the restaurant orderable:
categories, menu items with price and availability, tables with printed QR
links, and the name/address/service/PPN settings that drive every total.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] `/admin/menu` lists categories with items, creates and edits both, and saves a price change that appears on `/pos` immediately
- [ ] Marking an item unavailable hides it from new orders and from the guest menu, without touching existing orders
- [ ] `/admin/tables` creates a table, shows a QR link for it, and regenerating the token makes the old link stop working
- [ ] `/admin/settings` saves name, address, phone, service %, and PPN %; values persist and defaults exist on first visit
- [ ] Every one of these mutations refuses a non-OWNER session server-side
- [ ] All money inputs accept whole rupiah; validation errors render next to the field
