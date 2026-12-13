import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { getBoard } from "@/lib/orders";
import { getOpenShift } from "@/lib/shifts";
import { formatIDR } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { AutoRefresh } from "@/components/auto-refresh";
import { ShiftCard } from "@/components/shift-card";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { resolveRequestAction } from "@/app/actions/shift";
import { Card, EmptyState, SectionTitle, StatusPill } from "@/components/ui";
import type { OrderView } from "@/lib/orders";

export const instant = false;

const TYPE_LABEL = { DINE_IN: "Dine-in", TAKEAWAY: "Takeaway", DELIVERY: "Delivery" } as const;

export default async function PosPage() {
  const session = await requireStaff(["CASHIER", "OWNER"]);
  const [board, shift] = await Promise.all([getBoard(), getOpenShift(session.staffId)]);
  const cashSoFar = shift
    ? shift.payments.reduce(
        (sum, payment) =>
          payment.method === "CASH" ? sum + payment.amount - (payment.change ?? 0) : sum,
        0,
      )
    : 0;

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Kasir</h1>
          <p className="text-sm text-muted">
            {board.open.length + board.active.length + board.ready.length} pesanan aktif hari ini.
          </p>
        </div>
        <Link
          href="/pos/new"
          className="inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-medium text-white hover:bg-brand-strong"
        >
          + Pesanan baru
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <ShiftCard
          open={shift ? { id: shift.id, openingCash: shift.openingCash, openedAt: shift.openedAt.toISOString() } : null}
          cashSoFar={cashSoFar}
        />
        <Card className="p-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Permintaan tamu</p>
              <p className="mt-0.5 text-xs text-muted">
                Panggil pelayan / minta bill dari QR meja.
              </p>
            </div>
            <span className="text-2xl font-semibold">{board.requests.length}</span>
          </div>
          <ul className="mt-3 space-y-1.5">
            {board.requests.length === 0 ? (
              <li className="text-xs text-muted">Tidak ada permintaan terbuka.</li>
            ) : (
              board.requests.map((request) => (
                <li key={request.id}>
                  <ActionForm
                    action={resolveRequestAction}
                    className="flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-2"
                  >
                    <input type="hidden" name="id" value={request.id} />
                    <span className="text-xs">
                      <strong className="font-semibold">Meja {request.tableCode}</strong>{" "}
                      {request.type === "CALL" ? "memanggil pelayan" : "minta bill"}
                    </span>
                    <SubmitButton size="sm" variant="secondary" pendingLabel="…">
                      Selesai
                    </SubmitButton>
                  </ActionForm>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>

      <OrderSection
        title="Draft"
        hint="Belum dikirim ke dapur"
        orders={board.open}
        empty="Belum ada pesanan baru."
      />
      <OrderSection title="Di dapur" orders={board.active} empty="Dapur sedang kosong." />
      <OrderSection title="Siap diantar" orders={board.ready} empty="Tidak ada yang menunggu diantar." />
    </div>
  );
}

function OrderSection({
  title,
  hint,
  orders,
  empty,
}: {
  title: string;
  hint?: string;
  orders: OrderView[];
  empty: string;
}) {
  return (
    <section>
      <SectionTitle title={title} count={orders.length} action={hint ? <span className="text-xs text-muted">{hint}</span> : null} />
      {orders.length === 0 ? (
        <EmptyState title={`${title} kosong`} body={empty} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/pos/order/${order.id}`}
                className="block rounded-xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(25,23,20,0.05)] transition-colors hover:border-brand/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="money text-base font-semibold">{order.code}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {TYPE_LABEL[order.type]}
                      {order.table ? ` · Meja ${order.table.code}` : ""}
                    </p>
                  </div>
                  <StatusPill status={order.status} />
                </div>
                <div className="mt-3 flex items-end justify-between text-sm">
                  <span className="text-xs text-muted">
                    {order.items.reduce((sum, item) => sum + item.qty, 0)} item ·{" "}
                    {order.payments.length > 0
                      ? `dibayar ${formatIDR(order.payments.reduce((s, p) => s + p.amount, 0))}`
                      : "belum dibayar"}
                  </span>
                  <span className="money font-semibold">{formatIDR(order.total)}</span>
                </div>
                {order.status === "OPEN" ? (
                  <p className="mt-2 text-[11px] font-medium text-warn">
                    {STATUS_LABEL.OPEN} — kirim ke dapur dari halaman pesanan
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
