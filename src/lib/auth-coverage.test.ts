import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Every server action that touches domain data must call requireStaff() or
 * apiSession() in its own body. `auth.ts` is exempt: login/opening a session
 * happens before a session exists, and logout only clears it.
 */
const DIR = "src/app/actions";
const EXEMPT = new Set(["auth.ts", "types.ts"]);

test("every mutating server action is guarded by requireStaff()", () => {
  const files = readdirSync(DIR).filter((file) => file.endsWith(".ts") && !EXEMPT.has(file));
  assert.ok(files.length >= 3, `expected guarded action files, found ${files.length}`);

  for (const file of files) {
    const source = readFileSync(join(DIR, file), "utf8");
    assert.ok(source.includes('"use server"'), `${file} must start with "use server"`);
    const actions = source.split(/export async function /).slice(1);
    assert.ok(actions.length > 0, `${file} exports no actions`);
    for (const action of actions) {
      const name = action.slice(0, action.indexOf("("));
      assert.ok(
        action.includes("requireStaff("),
        `${file}: ${name} does not call requireStaff() — every export is a public endpoint`,
      );
    }
  }
});

test("route handlers that expose staff data check a session", () => {
  for (const file of ["src/app/api/board/route.ts", "src/app/api/kitchen/route.ts"]) {
    const source = readFileSync(file, "utf8");
    assert.ok(source.includes("apiSession("), `${file} must call apiSession()`);
  }
});
