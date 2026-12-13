# 12: Shift cash drawer, partial payments, audit log, report delta

**What to build:** A cashier opens a shift with opening cash, takes partial
payments until the order is settled, and closes the shift with counted cash so
the variance is known. Voids, discounts, and payments are attributable in an
audit log, and the daily report includes them.

**Blocked by:** 06, 09

**Status:** ready-for-agent

- [ ] `/pos` shows the open shift with its opening cash, or a form to open one; a second shift cannot be opened by the same staff
- [ ] Payment accepts a partial amount; the order shows remaining and stays open until the last payment
- [ ] The final payment with cash produces change; overpaying the remaining balance is refused before that point
- [ ] Closing a shift asks for counted cash and shows expected cash and the variance; closing twice returns the stored result
- [ ] Every payment, void, discount, merge, move, shift open/close, and settings change writes an audit row with the staff id
- [ ] `/admin/audit` lists the last 100 audit rows with actor, action, entity, and time
- [ ] The daily report shows gross, discount, service, PPN, revenue by method including discounts, and shift variances
