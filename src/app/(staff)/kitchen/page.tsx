import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { getKitchenQueue } from "@/lib/orders";
import { AutoRefresh } from "@/components/auto-refresh";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { tickItemAction } from "@/app/actions/orders";
import { EmptyState, StatusPill, cx } from "@/components/ui";
import type { Station } from "@/generated/prisma/enums";

export const instant = false;

const TABS: { value: Station | "ALL"; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "KITCHEN", label: "Dapur" },
  { value: "BAR", label: "Bar" },
];

export default async function KitchenPage({ searchParams }: PageProps<"/kitchen">) {
  await requireStaff(["KITCHEN", "CASHIER", "OWNER"]);
  const params = await searchParams;
  const raw = typeof params.station === "string" ? params.station : "ALL";
  const selected: Station | "ALL" = raw === "KITCHEN" || raw === "BAR" ? raw : "ALL";
  const orders = await getKitchenQueue(selected === "ALL" ? undefined : selected);

  return (
    <div className="space-y-4">
      <AutoRefresh intervalMs={4000} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Dapur</h1>
          <p className="text-sm text-muted">{orders.length} tiket aktif. Ketuk item saat siap.</p>
        </div>
        <nav aria-label="Filter stasiun" className="flex gap-1 rounded-lg border border-line bg-surface p-1">
          {TABS.map((tab) => (
            <Link
              key={tab.value}
              href={tab.value === "ALL" ? "/kitchen" : `/kitchen?station=${tab.value}`}
              aria-current={selected === tab.value ? "page" : undefined}
              className={cx(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                selected === tab.value ? "bg-ink text-white" : "text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="Tidak ada tiket" body="Tiket baru muncul setelah kasir mengirim pesanan." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const readyCount = order.items.filter((item) => item.status === "READY").length;
            return (
              <li
                key={order.id}
                className="flex flex-col rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(25,23,20,0.05)]"
              >
                <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
                  <div>
                    <p className="money text-base font-semibold">{order.code}</p>
                    <p className="text-xs text-muted">
                      {order.table ? `Meja ${order.table.code}` : "Takeaway"}
                      {order.customerName ? ` · ${order.customerName}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusPill status={order.status} />
                    <p className="mt-1 text-[11px] text-muted">
                      {readyCount}/{order.items.length} siap
                    </p>
                  </div>
                </div>
                <ul className="flex-1 divide-y divide-line">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className={cx("text-sm", item.status === "READY" && "text-muted line-through")}>
                          <span className="money font-semibold">{item.qty}×</span> {item.nameSnapshot}
                        </p>
                        {item.optionName ? <p className="text-xs text-muted">{item.optionName}</p> : null}
                        {item.note ? <p className="text-xs font-medium text-warn">“{item.note}”</p> : null}
                        <p className="text-[10px] uppercase tracking-wide text-muted">
                          {item.station === "BAR" ? "Bar" : "Dapur"}
                        </p>
                      </div>
                      <ActionForm action={tickItemAction}>
                        <input type="hidden" name="itemId" value={item.id} />
                        <input type="hidden" name="ready" value={item.status === "READY" ? "0" : "1"} />
                        <SubmitButton
                          size="sm"
                          variant={item.status === "READY" ? "ghost" : "secondary"}
                          pendingLabel="…"
                        >
                          {item.status === "READY" ? "Batal" : "Siap"}
                        </SubmitButton>
                      </ActionForm>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-line px-4 py-2">
                  <Link
                    href={`/print/kitchen/${order.id}`}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Cetak tiket →
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
