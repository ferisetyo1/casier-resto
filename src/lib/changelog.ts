import { readFileSync } from "node:fs";
import { join } from "node:path";

export type ReleaseSection = { title: string; items: string[] };

export type Release = {
  version: string;
  date: string;
  summary: string[];
  sections: ReleaseSection[];
};

const HEADING = /^##\s+\[?(\d+\.\d+\.\d+)\]?\s*[—–-]?\s*(\d{4}-\d{2}-\d{2})?/;
const BULLET = /^\s*[-*]\s+/;
const CONTINUATION = /^\s{2,}\S/;

/** Markdown emphasis is dropped; inline `code` is kept for the renderer to highlight. */
function clean(text: string) {
  return text.replace(/\*\*/g, "").trim();
}

/**
 * Parses a Keep-a-Changelog file into releases, newest first as written.
 * Deliberately a subset: release headings, `###` sections, bullets with
 * indented continuations, and the summary paragraph between them.
 */
export function parseChangelog(markdown: string): Release[] {
  const releases: Release[] = [];
  let release: Release | null = null;
  let section: ReleaseSection | null = null;
  let last = "";

  for (const raw of markdown.split(/\r?\n/)) {
    if (raw.startsWith("## ")) {
      const match = HEADING.exec(raw);
      if (!match) {
        release = null;
        section = null;
        continue;
      }
      release = { version: match[1], date: match[2] ?? "", summary: [], sections: [] };
      releases.push(release);
      section = null;
      last = "";
      continue;
    }

    if (!release) continue;

    if (raw.startsWith("### ")) {
      section = { title: raw.slice(4).trim(), items: [] };
      release.sections.push(section);
      last = "";
      continue;
    }

    if (!raw.trim()) continue;

    if (BULLET.test(raw)) {
      last = clean(raw.replace(BULLET, ""));
      (section ? section.items : release.summary).push(last);
      continue;
    }

    if (CONTINUATION.test(raw) && last) {
      const merged = `${last} ${clean(raw)}`;
      const target = section ? section.items : release.summary;
      target[target.length - 1] = merged;
      last = merged;
      continue;
    }

    if (section) {
      last = clean(raw);
      section.items.push(last);
    } else {
      last = clean(raw);
      release.summary.push(last);
    }
  }

  return releases;
}

/** Read once at build: the changelog page is prerendered, so no runtime file access. */
const source = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");

export const RELEASES: Release[] = parseChangelog(source);

/** The one version the app claims to be. Package.json must agree (see test). */
export const CURRENT_VERSION: string = RELEASES[0]?.version ?? "0.0.0";
