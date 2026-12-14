"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { cx } from "@/components/ui";
import { SiteFooter } from "@/components/site-footer";
import { roleLabel } from "@/lib/roles";
import type { Session } from "@/lib/session";
import type { StaffRole } from "@/generated/prisma/enums";

const NAV: { href: string; label: string; roles: StaffRole[] }[] = [
  { href: "/pos", label: "Kasir", roles: ["CASHIER", "OWNER"] },
  { href: "/pos/tables", label: "Meja", roles: ["CASHIER", "OWNER"] },
  { href: "/kitchen", label: "Dapur", roles: ["KITCHEN", "CASHIER", "OWNER"] },
  { href: "/admin", label: "Kelola", roles: ["OWNER"] },
];

function isActive(pathname: string, href: string) {
  if (href === "/pos") return pathname === "/pos" || pathname.startsWith("/pos/order");
  if (href === "/admin") return pathname.startsWith("/admin");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  session,
  restaurantName,
  version,
  children,
  wide,
}: {
  session: Session;
  restaurantName: string;
  version: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const pathname = usePathname();
  const items = NAV.filter((item) => item.roles.includes(session.role));
  const width = wide ? "max-w-7xl" : "max-w-6xl";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className={cx("mx-auto flex w-full items-center gap-4 px-4 py-3", width)}>
          <Link href="/" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="grid size-9 place-items-center rounded-xl bg-brand text-[13px] font-bold tracking-tight text-white shadow-[0_1px_2px_rgba(26,23,19,0.2)]"
            >
              KR
            </span>
            <span className="display hidden text-[17px] leading-none sm:block">{restaurantName}</span>
          </Link>
          <nav aria-label="Navigasi utama" className="-mx-1 flex flex-1 gap-1 overflow-x-auto px-1">
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-ink text-white shadow-[0_1px_2px_rgba(26,23,19,0.2)]"
                      : "text-muted hover:bg-paper hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted sm:block">
              {session.name} · {roleLabel(session.role)}
            </span>
            <form action={logout}>
              <button className="rounded-full px-3 py-2 text-xs font-medium text-muted hover:bg-paper hover:text-ink">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className={cx("mx-auto flex w-full flex-1 flex-col px-4 py-6", width)}>
        <div className="flex-1">{children}</div>
        <SiteFooter version={version} />
      </main>
    </div>
  );
}

