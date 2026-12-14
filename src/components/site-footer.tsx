import Link from "next/link";
import { cx } from "@/components/ui";

/**
 * Version + release-notes link. `version` is passed in because this renders
 * inside client components (AppShell); reading the changelog is server-only.
 */
export function SiteFooter({ version, className }: { version: string; className?: string }) {
  return (
    <footer
      className={cx(
        "no-print mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-muted",
        className,
      )}
    >
      <span>Kasir Resto v{version}</span>
      <Link href="/changelog" className="rounded-full px-2 py-1 font-medium hover:bg-neutral-soft hover:text-ink">
        Riwayat rilis
      </Link>
    </footer>
  );
}
