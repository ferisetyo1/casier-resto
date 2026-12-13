import assert from "node:assert/strict";
import test from "node:test";
import { DomainError, errorMessage } from "./errors.ts";

test("domain errors surface their message", () => {
  assert.equal(errorMessage(new DomainError("Meja sudah dipakai")), "Meja sudah dipakai");
});

test("unknown errors fall back to a generic message", () => {
  assert.equal(errorMessage(undefined), "Terjadi kesalahan. Coba lagi.");
  assert.equal(
    errorMessage(new Error("x".repeat(200))),
    "Terjadi kesalahan. Coba lagi.",
  );
});

test("next control flow errors are rethrown, never shown as a message", () => {
  assert.throws(
    () => errorMessage(Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/pos;307" })),
    /NEXT_REDIRECT/,
  );
  assert.throws(
    () => errorMessage(Object.assign(new Error("NEXT_NOT_FOUND"), { digest: "NEXT_NOT_FOUND" })),
    /NEXT_NOT_FOUND/,
  );
});
