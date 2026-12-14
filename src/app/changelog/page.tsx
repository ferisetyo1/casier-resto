import type { Metadata } from "next";
import Link from "next/link";
import { RELEASES } from "@/lib/changelog";
import { Card, cx } from "@/components/ui";

export const metadata: Metadata = { title: "Riwayat rilis" };

/** Inline `code` spans, the only markdown the changelog uses inside a bullet. */
function ItemText({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="rounded bg-paper px-1 py-0.5 font-mono text-[0.92em] text-ink">
            {part}
          </code>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export default function ChangelogPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <header className="mb-6">
        <p className="eyebrow">Kasir Resto</p>
        <h1 className="display mt-1 text-3xl text-ink">Riwayat rilis</h1>
        <p className="mt-1 text-sm text-muted">
          Setiap rilis yang sudah dipakai di produksi, terbaru di atas.
        </p>
      </header>

      <ol className="space-y-4">
        {RELEASES.map((release, index) => (
          <li key={release.version}>
            <Card className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="display text-xl text-ink">
                  v{release.version}
                  {index === 0 ? (
                    <span className="ml-2 rounded-full bg-ok-soft px-2 py-0.5 align-middle text-[11px] font-semibold tracking-wide text-ok uppercase">
                      terbaru
                    </span>
                  ) : null}
                </h2>
                <time dateTime={release.date} className="money text-xs text-muted">
                  {release.date}
                </time>
              </div>

              {release.summary.length > 0 ? (
                <p className="mt-2 text-sm text-ink/80">
                  <ItemText text={release.summary.join(" ")} />
                </p>
              ) : null}

              <div className={cx("space-y-4", release.sections.length > 0 && "mt-4")}>
                {release.sections.map((section) => (
                  <section key={section.title}>
                    <h3 className="eyebrow">{section.title}</h3>
                    <ul className="mt-1.5 space-y-1.5">
                      {section.items.map((item, itemIndex) => (
                        <li key={itemIndex} className="flex gap-2 text-sm leading-relaxed text-ink/90">
                          <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-brand/60" />
                          <span>
                            <ItemText text={item} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </Card>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-center text-xs text-muted">
        <Link href="/" className="font-medium hover:text-ink">
          Kembali ke aplikasi
        </Link>
      </p>
    </div>
  );
}
