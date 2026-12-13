# 09: Order types, menu options, discount, and menu search

**What to build:** A cashier can mark an order Dine-in, Takeaway, or Delivery
(with name/phone/address), pick a priced option for items that have one, search
the menu, and apply a reasoned discount. Guests get the same options and search.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] New orders choose Dine-in (with table), Takeaway, or Delivery; delivery requires name and phone and shows the address on the receipt
- [ ] Service charge is zero for Takeaway and Delivery, 5% for Dine-in, and the order snapshots the percentage used
- [ ] Items with options require a choice before the line is added; the option name and price delta appear on the cart line, KDS, and receipt
- [ ] Discount by percent or rupiah with a required reason; the cart shows gross, discount, service, PPN, and total that reconcile exactly
- [ ] A discount above 30% is refused for a Kasir and allowed for the Pemilik
- [ ] Menu search filters both the POS picker and the guest menu, case-insensitive
- [ ] Pricing tests cover discount clamping, service-after-discount, and zero service for takeaway
