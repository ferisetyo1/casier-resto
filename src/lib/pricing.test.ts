import assert from "node:assert/strict";
import test from "node:test";
import {
  computeChange,
  computeDiscount,
  computeTotals,
  cashIn,
  expectedCash,
  isCashSufficient,
  remaining,
} from "./pricing.ts";

const NO_DISCOUNT = { servicePercent: 0, taxPercent: 0 };

test("cash in counts the net amount once and ignores non-cash", () => {
  const payments = [
    { method: "CASH", amount: 80000 },
    { method: "QRIS", amount: 25000 },
  ];
  assert.equal(cashIn(payments), 80000);
  assert.equal(expectedCash(200000, payments), 280000);
});

test("no tax, no service: total equals subtotal", () => {
  assert.deepEqual(computeTotals([{ price: 21000, qty: 2 }], NO_DISCOUNT), {
    gross: 42000,
    discount: 0,
    subtotal: 42000,
    service: 0,
    tax: 0,
    total: 42000,
  });
});

test("service applies to the discounted subtotal, PPN to subtotal + service", () => {
  const t = computeTotals([{ price: 52000, qty: 1 }], {
    servicePercent: 5,
    taxPercent: 11,
    discountType: "AMOUNT",
    discountValue: 2000,
  });
  assert.equal(t.gross, 52000);
  assert.equal(t.discount, 2000);
  assert.equal(t.subtotal, 50000);
  assert.equal(t.service, 2500);
  assert.equal(t.tax, Math.round(52500 * 0.11));
  assert.equal(t.total, 50000 + 2500 + (t.tax as number));
});

test("total is always the exact sum of its components", () => {
  for (const price of [1, 999, 1234, 21000, 33333]) {
    for (const qty of [1, 2, 7]) {
      for (const servicePercent of [0, 5, 7.5, 10]) {
        for (const taxPercent of [0, 10, 11, 12.5]) {
          for (const discountType of ["NONE", "PERCENT", "AMOUNT"] as const) {
            for (const discountValue of [0, 5, 2500]) {
              const t = computeTotals([{ price, qty }], {
                servicePercent,
                taxPercent,
                discountType,
                discountValue,
              });
              assert.equal(
                t.total,
                t.subtotal + t.service + t.tax,
                `price=${price} qty=${qty} service=${servicePercent} tax=${taxPercent} ${discountType}=${discountValue}`,
              );
              assert.equal(t.subtotal, t.gross - t.discount);
              assert.ok(Number.isInteger(t.service) && Number.isInteger(t.tax));
              assert.ok(t.discount <= t.gross);
            }
          }
        }
      }
    }
  }
});

test("percent discount clamps at 100 and amount discount clamps at gross", () => {
  assert.equal(computeDiscount(10000, "PERCENT", 150), 10000);
  assert.equal(computeDiscount(10000, "PERCENT", -10), 0);
  assert.equal(computeDiscount(10000, "AMOUNT", 25000), 10000);
  assert.equal(computeDiscount(10000, "AMOUNT", 2500), 2500);
  assert.equal(computeDiscount(10000, "NONE", 2500), 0);
});

test("negative or absurd percentages clamp instead of producing negative money", () => {
  const t = computeTotals([{ price: 10000, qty: 1 }], {
    servicePercent: -5,
    taxPercent: 250,
  });
  assert.equal(t.service, 0);
  assert.equal(t.tax, 10000);
});

test("empty cart totals to zero", () => {
  assert.deepEqual(
    computeTotals([], { servicePercent: 10, taxPercent: 11, discountType: "PERCENT", discountValue: 10 }),
    { gross: 0, discount: 0, subtotal: 0, service: 0, tax: 0, total: 0 },
  );
});

test("cash sufficiency, change, and remaining balance", () => {
  assert.equal(isCashSufficient(60606, 60606), true);
  assert.equal(isCashSufficient(60606, 60000), false);
  assert.equal(isCashSufficient(60606, Number.NaN), false);
  assert.equal(computeChange(60606, 70000), 9394);
  assert.equal(computeChange(60606, 60000), 0);
  assert.equal(remaining(100000, 40000), 60000);
  assert.equal(remaining(100000, 140000), 0);
});
