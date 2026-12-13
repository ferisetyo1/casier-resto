import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { getOrder, getBoard } from "@/lib/orders";
import { listTables, getMenu } from "@/lib/menu";
import { getSettings } from "@/lib/settings";
import { formatIDR, remaining } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { formatTime } from "@/lib/format";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { sendOrderAction, serveOrderAction } from "@/app/actions/orders";
import { AddItems } from "@/components/add-items";
import { DiscountForm, MergeOrderForm, MoveTableForm, VoidForm } from "@/components/order-actions";
import { PayForm } from "@/components/pay-form";
import { Card, Money, SectionTitle, StatusPill } from "@/components/ui";

export const instant = false;

const TYPE_LABEL = { DINE_IN: "Dine-in", TAKEAWAY: "Takeaway", DELIVERY: "Delivery" } as const;

export default async function OrderPage({ params }: PageProps<"/pos/order/[id]">) {
  await requireStaff(["CASHIER", "OWNER"]);
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const [tables, menu, settings, board] = await Promise.all([
    listTables(),
    getMenu({ onlyAvailable: true }),
    getSettings(),
    getBoard(),
  ]);

  const paid = order.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const due = remaining(order.total, paid);
  const editable = order.status === "OPEN";
  const addable = editable || order.status === "QUEUED" || order.status === "PREPARING";
  const closable = order.status !== "PAID" && order.status !== "VOID";
  const candidates = board.open
    .filter((candidate) => candidate.id !== order.id && candidate.type === order.type)
    .map((candidate) => ({ id: candidate.id, code: candidate.code }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/pos" className="text-xs font-medium text-muted hover:text-ink">
            ← Kasir
          </Link>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="money text-xl font-semibold">{order.code}</h1>
            <StatusPill status={order.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {TYPE_LABEL[order.type]}
            {order.table ? ` · Meja ${order.table.code}` : ""}
            {order.customerName ? ` · ${order.customerName}` : ""}
            {order.customerPhone ? ` · ${order.customerPhone}` : ""}
          </p>
          {order.deliveryAddress ? (
            <p className="text-sm text-muted">Antar: {order.deliveryAddress}</p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Link
            href={`/print/kitchen/${order.id}`}
            className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-paper"
          >
            Tiket dapur
          </Link>
          <Link
            href={`/print/receipt/${order.id}`}
            className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-paper"
          >
            Struk
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-sm font-semibold">Item pesanan</h2>
              <span className="text-xs text-muted">
                {order.items.reduce((sum, item) => sum + item.qty, 0)} item
              </span>
            </div>
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">
                      {item.qty}× {item.nameSnapshot}
                    </p>
                    {item.optionName ? (
                      <p className="text-xs text-muted">{item.optionName}</p>
                    ) : null}
                    {item.note ? <p className="text-xs text-muted">“{item.note}”</p> : null}
                    <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted">
                      {item.station === "BAR" ? "Bar" : "Dapur"} · {item.status === "READY" ? "siap" : "menunggu"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="money text-sm font-medium">
                      {formatIDR(item.priceSnapshot * item.qty)}
                    </p>
                    <p className="money text-[11px] text-muted">{formatIDR(item.priceSnapshot)} / item</p>
                  </div>
                </li>
              ))}
            </ul>
            {addable ? (
              <div className="border-t border-line p-3">
                <AddItems orderId={order.id} menu={menu} taxPercent={settings.taxPercent} />
              </div>
            ) : null}
          </Card>

          {order.note ? (
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Catatan</p>
              <p className="mt-1 text-sm">{order.note}</p>
            </Card>
          ) : null}

          {order.payments.length > 0 ? (
            <Card className="p-4">
              <SectionTitle title="Pembayaran" count={order.payments.length} />
              <ul className="space-y-1 text-sm">
                {order.payments.map((payment) => (
                  <li key={payment.id} className="flex justify-between">
                    <span className="text-muted">
                      {payment.method === "CASH" ? "Tunai" : "QRIS"}
                      {payment.change ? ` · kembali ${formatIDR(payment.change)}` : ""}
                    </span>
                    <Money value={payment.amount} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <dl className="space-y-1.5 text-sm">
              {order.discountAmount > 0 ? (
                <>
                  <Row label="Bruto" value={order.gross} />
                  <Row label="Diskon" value={-order.discountAmount} tone="ok" />
                </>
              ) : null}
              <Row label="Subtotal" value={order.subtotal} />
              {order.service > 0 ? (
                <Row label={`Service ${order.servicePercent}%`} value={order.service} />
              ) : null}
              {order.tax > 0 ? <Row label={`PPN ${order.taxPercent}%`} value={order.tax} /> : null}
              <div className="flex items-center justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="money">{formatIDR(order.total)}</dd>
              </div>
              {paid > 0 && due > 0 ? <Row label="Sudah dibayar" value={paid} /> : null}
              {due > 0 && paid > 0 ? (
                <div className="flex items-center justify-between font-semibold text-danger">
                  <dt>Sisa</dt>
                  <dd className="money">{formatIDR(due)}</dd>
                </div>
              ) : null}
            </dl>
            {order.discountReason ? (
              <p className="mt-2 rounded-lg bg-ok-soft px-2 py-1.5 text-xs text-ok">
                Diskon: {order.discountReason}
              </p>
            ) : null}
          </Card>

          {editable ? (
            <Card className="space-y-2 p-4">
              <ActionForm action={sendOrderAction}>
                <input type="hidden" name="orderId" value={order.id} />
                <SubmitButton block size="lg" pendingLabel="Mengirim…">
                  Kirim ke dapur
                </SubmitButton>
              </ActionForm>
              <p className="text-center text-[11px] text-muted">
                Setelah dikirim, item lama tidak bisa diubah. Item tambahan masuk sebagai
                putaran baru ke dapur.
              </p>
            </Card>
          ) : null}

          {order.status === "READY" ? (
            <Card className="p-4">
              <ActionForm action={serveOrderAction}>
                <input type="hidden" name="orderId" value={order.id} />
                <SubmitButton block variant="secondary" pendingLabel="Memproses…">
                  Tandai disajikan
                </SubmitButton>
              </ActionForm>
            </Card>
          ) : null}

          {order.status === "READY" || order.status === "SERVED" ? (
            <Card className="p-4">
              <h2 className="mb-3 text-sm font-semibold">Pembayaran</h2>
              <PayForm orderId={order.id} total={order.total} paid={paid} remaining={due} />
            </Card>
          ) : null}

          {closable ? (
            <Card className="space-y-2 p-4">
              <DiscountForm
                orderId={order.id}
                currentLabel={
                  order.discountAmount > 0
                    ? `Diskon aktif ${formatIDR(order.discountAmount)}`
                    : "Belum ada diskon"
                }
              />
              {order.type === "DINE_IN" ? (
                <MoveTableForm
                  orderId={order.id}
                  currentTableId={order.table?.id ?? null}
                  tables={tables}
                />
              ) : null}
              {candidates.length > 0 ? (
                <MergeOrderForm sourceId={order.id} candidates={candidates} />
              ) : null}
              <VoidForm orderId={order.id} />
            </Card>
          ) : null}

          {order.voidReason ? (
            <Card className="border-danger/30 bg-danger-soft p-4">
              <p className="text-sm font-medium text-danger">Void: {order.voidReason}</p>
            </Card>
          ) : null}

          <p className="text-center text-[11px] text-muted">
            Status: {STATUS_LABEL[order.status]} · dibuat{" "}
            {formatTime(order.createdAt)}
          </p>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: number; tone?: "ok" }) {
  return (
    <div className="flex items-center justify-between text-muted">
      <dt>{label}</dt>
      <dd className={tone === "ok" ? "money text-ok" : "money"}>{formatIDR(value)}</dd>
    </div>
  );
}
