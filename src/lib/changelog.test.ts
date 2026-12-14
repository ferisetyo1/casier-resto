import assert from "node:assert/strict";
import test from "node:test";
import { CURRENT_VERSION, RELEASES, parseChangelog } from "./changelog.ts";

const SAMPLE = `# Changelog

Intro line that is not a release.

## [1.2.0] — 2026-12-20

Ringkasan rilis ini dirapikan.

### Ditambahkan

- **Halaman rilis** baru di \`/changelog\`.
- Item panjang yang
  berlanjut di baris berikutnya.

### Diperbaiki

- Footer memuat versi.

## [1.1.0] — 2026-12-14

Rilis sebelumnya.

### Ditambahkan

- Foto menu.
`;

test("parseChangelog reads versions, dates, sections and bullets", () => {
  const releases = parseChangelog(SAMPLE);
  assert.equal(releases.length, 2);
  assert.equal(releases[0].version, "1.2.0");
  assert.equal(releases[0].date, "2026-12-20");
  assert.deepEqual(releases[0].summary, ["Ringkasan rilis ini dirapikan."]);
  assert.deepEqual(
    releases[0].sections.map((section) => section.title),
    ["Ditambahkan", "Diperbaiki"],
  );
  assert.deepEqual(releases[0].sections[0].items, [
    "Halaman rilis baru di `/changelog`.",
    "Item panjang yang berlanjut di baris berikutnya.",
  ]);
  assert.deepEqual(releases[1].sections[0].items, ["Foto menu."]);
});

test("the real changelog parses into releases that match the shipped version", () => {
  assert.ok(RELEASES.length >= 2, "expected at least two releases");
  assert.equal(RELEASES[0].version, CURRENT_VERSION);
  assert.match(RELEASES[0].date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(RELEASES[0].sections.length > 0, "latest release has no sections");
  for (const release of RELEASES) {
    assert.doesNotMatch(release.version, /\*\*/, "versions must not carry markdown");
    for (const section of release.sections) {
      assert.ok(section.items.length > 0, `${release.version}/${section.title} is empty`);
    }
  }
});

test("CURRENT_VERSION equals package.json version", async () => {
  const pkg = await import("../../package.json", { with: { type: "json" } });
  assert.equal(CURRENT_VERSION, pkg.default.version);
});
