import assert from "node:assert/strict";
import test from "node:test";
import {
  formatOrderCode,
  jakartaDayKey,
  jakartaDayRange,
  tablePrefix,
  withSequenceRetry,
} from "./order-code.ts";

test("table prefix keeps alphanumerics and falls back to TA", () => {
  assert.equal(tablePrefix("A1"), "A1");
  assert.equal(tablePrefix("take away"), "TAKE");
  assert.equal(tablePrefix(""), "TA");
  assert.equal(tablePrefix(null), "TA");
  assert.equal(tablePrefix("a-12"), "A12");
});

test("order code is zero padded to three digits", () => {
  assert.equal(formatOrderCode("A1", 1), "A1-001");
  assert.equal(formatOrderCode("A1", 42), "A1-042");
  assert.equal(formatOrderCode("A1", 1234), "A1-1234");
  assert.equal(formatOrderCode("", 7), "TA-007");
});

test("jakarta day range is a 24h window starting at 00:00 Jakarta", () => {
  const noonUtc = new Date("2026-12-13T05:00:00.000Z");
  assert.equal(jakartaDayKey(noonUtc), "2026-12-13");
  const { start, end } = jakartaDayRange(noonUtc);
  assert.equal(start.toISOString(), "2026-12-12T17:00:00.000Z");
  assert.equal(end.getTime() - start.getTime(), 24 * 60 * 60 * 1000);
});

test("jakarta day key rolls over at 17:00 UTC", () => {
  assert.equal(jakartaDayKey(new Date("2026-12-13T16:59:00.000Z")), "2026-12-13");
  assert.equal(jakartaDayKey(new Date("2026-12-13T17:00:00.000Z")), "2026-12-14");
});

test("sequence retry retries only unique violations", async () => {
  const unique = Object.assign(new Error("duplicate"), { code: "P2002" });
  let calls = 0;
  const code = await withSequenceRetry(5, async (sequence) => {
    calls += 1;
    if (sequence < 7) throw unique;
    return formatOrderCode("A1", sequence);
  });
  assert.equal(code, "A1-007");
  assert.equal(calls, 3);
});

test("sequence retry stops at the budget", async () => {
  const unique = Object.assign(new Error("duplicate"), { code: "P2002" });
  await assert.rejects(
    withSequenceRetry(1, async () => {
      throw unique;
    }),
    /duplicate/,
  );
});

test("sequence retry rethrows non-unique errors immediately", async () => {
  const boom = new Error("connection lost");
  let calls = 0;
  await assert.rejects(
    withSequenceRetry(1, async () => {
      calls += 1;
      throw boom;
    }),
    /connection lost/,
  );
  assert.equal(calls, 1);
});
