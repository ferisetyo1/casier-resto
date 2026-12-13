import assert from "node:assert/strict";
import test from "node:test";
import {
  ORDER_STATUSES,
  IllegalTransitionError,
  assertTransition,
  canTransition,
  isEditable,
  isPayable,
  isVoidable,
  statusAfterTick,
} from "./order-status.ts";

test("happy path edges are legal", () => {
  const path = ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED", "PAID"] as const;
  for (let i = 0; i < path.length - 1; i++) {
    assert.ok(canTransition(path[i], path[i + 1]), `${path[i]} -> ${path[i + 1]}`);
  }
  assert.ok(canTransition("READY", "PAID"));
});

test("terminal statuses never move", () => {
  for (const terminal of ["PAID", "VOID"] as const) {
    for (const next of ORDER_STATUSES) {
      assert.equal(canTransition(terminal, next), false, `${terminal} -> ${next}`);
    }
  }
});

test("skipping kitchen stages is refused", () => {
  assert.equal(canTransition("OPEN", "READY"), false);
  assert.equal(canTransition("OPEN", "SERVED"), false);
  assert.equal(canTransition("QUEUED", "SERVED"), false);
  assert.equal(canTransition("QUEUED", "READY"), false);
});

test("cancelling an unpaid order is allowed, a paid one is not", () => {
  for (const status of ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED"] as const) {
    assert.ok(canTransition(status, "VOID"));
    assert.ok(isVoidable(status));
  }
  assert.equal(isVoidable("PAID"), false);
});

test("assertTransition throws a named, user-facing error", () => {
  assert.throws(() => assertTransition("PAID", "OPEN"), (error: unknown) => {
    assert.ok(error instanceof IllegalTransitionError);
    // The message is rendered to staff, so it must not leak enum names.
    assert.ok(!/PAID|OPEN/.test(error.message), error.message);
    return true;
  });
});

test("only OPEN orders are editable, only READY/SERVED are payable", () => {
  assert.equal(isEditable("OPEN"), true);
  for (const status of ["QUEUED", "PREPARING", "READY", "SERVED", "PAID", "VOID"] as const) {
    assert.equal(isEditable(status), false);
  }
  assert.equal(isPayable("READY"), true);
  assert.equal(isPayable("SERVED"), true);
  assert.equal(isPayable("OPEN"), false);
  assert.equal(isPayable("PAID"), false);
});

test("ticking the last item makes the order ready", () => {
  assert.equal(statusAfterTick("QUEUED", false), "PREPARING");
  assert.equal(statusAfterTick("QUEUED", true), "READY");
  assert.equal(statusAfterTick("PREPARING", false), "PREPARING");
  assert.equal(statusAfterTick("PREPARING", true), "READY");
  assert.equal(statusAfterTick("READY", true), "READY");
});
