import assert from "node:assert/strict";
import test from "node:test";
import {
  CURRENT_VERSION,
  PRODUCT_RELEASES,
  RELEASES,
  TECHNICAL_RELEASES,
  buildReleaseViews,
  parseChangelog,
} from "./changelog.ts";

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

test("buildReleaseViews joins the product text onto the technical release", () => {
  const technical = parseChangelog(SAMPLE);
  const product = parseChangelog(`## [1.2.0] — 2026-12-20

Versi ramah pengguna.

### Yang baru

- Riwayat rilis bisa dibaca siapa saja.
`);
  const views = buildReleaseViews(technical, product);

  assert.equal(views.length, 2);
  assert.deepEqual(views[0].highlights, ["Riwayat rilis bisa dibaca siapa saja."]);
  assert.deepEqual(views[0].summary, ["Versi ramah pengguna."]);
  assert.equal(views[0].details.length, 2, "technical sections are kept for the folded detail");
  assert.deepEqual(views[1].highlights, ["Foto menu."], "versions without product text fall back");
});

test("the real changelogs parse and agree on the shipped version", () => {
  assert.ok(TECHNICAL_RELEASES.length >= 3, "expected at least three releases");
  assert.equal(TECHNICAL_RELEASES[0].version, CURRENT_VERSION);
  assert.match(TECHNICAL_RELEASES[0].date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(PRODUCT_RELEASES.length >= 1, "product changelog is empty");
  assert.equal(RELEASES[0].version, CURRENT_VERSION);
  assert.ok(RELEASES[0].highlights.length > 0, "latest release has no client-facing bullets");

  const versions = new Set(PRODUCT_RELEASES.map((release) => release.version));
  assert.ok(versions.has(CURRENT_VERSION), `no product entry for ${CURRENT_VERSION}`);
  for (const release of PRODUCT_RELEASES) {
    assert.ok(release.sections.length > 0, `${release.version} has no product sections`);
  }
});

test("client-facing copy stays free of engineering jargon", () => {
  const jargon = /\b(blob|oidc|prisma|server action|endpoint|schema|migration|refactor|npm)\b/i;
  for (const release of PRODUCT_RELEASES) {
    const text = [...release.summary, ...release.sections.flatMap((section) => section.items)].join(" ");
    assert.doesNotMatch(text, jargon, `${release.version} leaks jargon: ${text.slice(0, 80)}`);
  }
});

test("CURRENT_VERSION equals package.json version", async () => {
  const pkg = await import("../../package.json", { with: { type: "json" } });
  assert.equal(CURRENT_VERSION, pkg.default.version);
});
