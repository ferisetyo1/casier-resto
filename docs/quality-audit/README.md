# Quality Audit

| | |
| --- | --- |
| Last audit | 2026-12-13 |
| Checkpoint | spec (pre-implementation, stage 6) |
| Scope | `.scratch/pos-core/` (discovery, spec, design, architecture, 8 tickets), `GLOSSARY.md`, `docs/agents/*`, `docs/adr/0001-0004` |
| Verdict | **Not ready to implement as written.** The product model is coherent and unusually well documented, but two order-lifecycle holes, an order-code schema defect, and a pricing contract that no planned test can falsify would ship money and kitchen-integrity bugs. Amend the spec/tickets (no code changes needed) before stage 7. |

## Contents
- [2026-12-13-spec-audit.md](2026-12-13-spec-audit.md) — findings, evidence, audit plan, remediation mapping

## Verdict summary
The spec is strong where it names a seam (pure `pricing`, `order-status`, `order-code`, the guest API) and weak where two artifacts disagree: the order code is specified per-day but constrained globally, `payOrder`'s documented guard contradicts the state machine, and the cashier's "second round" has no defined status outcome. Those are cheap to fix on paper now and expensive after eight tickets land. No application code exists, so every behavioral finding is a spec/architecture risk, not a confirmed runtime defect.

## Top priorities
1. **POS-02 / POS-03** — payment guard and add-items-after-send regress the order lifecycle; both break the two success measures the project exists for ("no order lost between floor and kitchen", "no order paid twice").
2. **POS-01** — `Order.code` is unique globally while the sequence is daily: day 2 collides on every repeated table/code, and the code is also the receipt and guest-status key.
3. **POS-06** — authorization is asserted in prose ("an action without a guard is a defect") with no enumerable check; the only acceptance criteria test two negative cases out of 16 actions plus 6 routes/print pages.

## Counts
| Severity | Count |
| -------- | ----- |
| Critical | 3 |
| High | 5 |
| Medium | 4 |
| Low | 0 |

By classification: Confirmed defect 4, Potential risk 7, Missing verification 1, Accepted trade-off 0 (five trade-offs reviewed and cited in the audit doc).

## Re-running this audit
Invoke `/quality-audit spec` again after the spec/ticket amendments; at stage 8 run `/quality-audit` (full) and re-check the same finding IDs.

## Not in this audit
No source, config, or test files were modified. No tests exist to run (see "Tests executed" in the audit doc); the only commands executed were read-only script lookups.
