import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { getTableMap } from "@/lib/orders";
import { formatIDR } from "@/lib/pricing";
import { AutoRefresh } from "@/components/auto-refresh";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { resolveRequestAction } from "@/app/actions/shift";
import { Card, StatusPill } from "@/components/ui";

export const instant = false;

function elapsed(from: Date): string {
  const minutes = Math.max(0, Math.round((Date.now() - from.getTime()) / 60000));
  if (minutes < 60) return `${minutes} mnt`;
  return `${Math.floor(minutes / 60)} j ${minutes % 60} mnt`;
}

export default async function TablesPage() {
  await requireStaff(["CASHIER", "OWNER"]);
  const tables = await getTableMap();

  return (
    <div className="space-y-4">
      <AutoRefresh />
      <div>
        <h1 className="display text-2xl text-ink">Peta meja</h1>
        <p className="text-sm text-muted">
          Status meja, pesanan aktif, dan permintaan tamu. Diperbarui tiap 5 detik.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((table) => {
          const active = table.orders[0];
          const ready = table.orders.find((order) => order.status === "READY");
          const waitingPay = table.orders.some((order) => order.status === "SERVED");
          const state = ready
            ? "Siap diantar"
            : waitingPay
              ? "Menunggu bayar"
              : active
                ? "Terisi"
                : "Kosong";
          const tone =
            state === "Kosong"
              ? "border-line bg-surface"
              : state === "Siap diantar"
                ? "border-ok/40 bg-ok-soft"
                : state === "Menunggu bayar"
                  ? "border-brand/30 bg-brand-soft"
                  : "border-warn/30 bg-warn-soft";

          return (
            <li key={table.id}>
              <div className={`rounded-xl border p-4 ${tone}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold">Meja {table.code}</p>
                    <p className="text-xs text-muted">{table.seats} kursi</p>
                  </div>
                  <span className="rounded-full bg-surface/70 px-2 py-1 text-[11px] font-medium">
                    {state}
                  </span>
                </div>

                {active ? (
                  <div className="mt-3 space-y-1 text-sm">
                    {table.orders.map((order) => (
                      <Link
                        key={order.id}
                        href={`/pos/order/${order.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-surface/80 px-2.5 py-2 hover:bg-surface"
                      >
                        <span className="flex items-center gap-2">
                          <span className="money font-medium">{order.code}</span>
                          <StatusPill status={order.status} />
                        </span>
                        <span className="money text-xs text-muted">{formatIDR(order.total)}</span>
                      </Link>
                    ))}
                    <p className="text-[11px] text-muted">
                      Duduk {elapsed(active.createdAt)} · {table.orders.length} pesanan
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-muted">Belum ada pesanan.</p>
                )}

                {table.requests.length > 0 ? (
                  <div className="mt-3 space-y-1">
                    {table.requests.map((request) => (
                      <ActionForm
                        key={request.id}
                        action={resolveRequestAction}
                        className="flex items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5"
                      >
                        <input type="hidden" name="id" value={request.id} />
                        <span className="text-xs font-medium">
                          {request.type === "CALL" ? "Memanggil pelayan" : "Minta bill"}
                        </span>
                        <SubmitButton size="sm" variant="ghost" pendingLabel="…">
                          Selesai
                        </SubmitButton>
                      </ActionForm>
                    ))}
                  </div>
                ) : null}

                <div className="mt-3">
                  <Link
                    href={`/pos/new?table=${table.id}`}
                    className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 text-xs font-medium hover:border-brand hover:text-brand"
                  >
                    + Pesanan meja ini
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {tables.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted">
          Belum ada meja. Tambahkan di{" "}
          <Link href="/admin/tables" className="text-brand hover:underline">
            Kelola → Meja
          </Link>
          .
        </Card>
      ) : null}
    </div>
  );
}
