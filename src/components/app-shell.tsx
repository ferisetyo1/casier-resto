"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { cx } from "@/components/ui";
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
  children,
  wide,
}: {
  session: Session;
  restaurantName: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const pathname = usePathname();
  const items = NAV.filter((item) => item.roles.includes(session.role));
  const width = wide ? "max-w-7xl" : "max-w-5xl";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className={cx("mx-auto flex w-full items-center gap-3 px-4 py-2.5", width)}>
          <Link href="/" className="flex items-center gap-2">
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-lg bg-brand text-sm font-bold text-white"
            >
              KR
            </span>
            <span className="hidden text-sm font-semibold sm:block">{restaurantName}</span>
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
                    "shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-ink text-white" : "text-muted hover:bg-paper hover:text-ink",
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
              <button className="rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-paper hover:text-ink">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className={cx("mx-auto w-full flex-1 px-4 py-5", width)}>{children}</main>
    </div>
  );
}

export function roleLabel(role: StaffRole): string {
  return role === "OWNER" ? "Pemilik" : role === "CASHIER" ? "Kasir" : "Dapur";
}
