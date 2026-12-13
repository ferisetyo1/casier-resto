import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { getOrder } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { formatIDR, remaining } from "@/lib/pricing";
import { PrintButton } from "@/components/auto-refresh";

export const instant = false;

const TYPE_LABEL = { DINE_IN: "Dine-in", TAKEAWAY: "Takeaway", DELIVERY: "Delivery" } as const;

export default async function ReceiptPage({ params }: PageProps<"/print/receipt/[id]">) {
  await requireStaff(["CASHIER", "OWNER"]);
  const { id } = await params;
  const [order, settings] = await Promise.all([getOrder(id), getSettings()]);
  if (!order) notFound();

  const paid = order.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const due = remaining(order.total, paid);
  const stamp = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(order.createdAt);

  return (
    <div className="min-h-dvh bg-neutral-soft py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[80mm] justify-between gap-2 px-2">
        <a href={`/pos/order/${order.id}`} className="text-sm font-medium text-muted hover:text-ink">
          ← Kembali
        </a>
        <PrintButton label="Cetak struk" />
      </div>

      <article className="receipt mx-auto max-w-[80mm] bg-white p-4 font-mono text-[11px] leading-snug text-black shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="text-center">
          <h1 className="text-sm font-bold uppercase tracking-wide">{settings.restaurantName}</h1>
          {settings.address ? <p>{settings.address}</p> : null}
          {settings.phone ? <p>{settings.phone}</p> : null}
        </header>

        <hr className="my-2 border-dashed border-black/40" />

        <div className="flex justify-between">
          <span>{order.code}</span>
          <span>{stamp}</span>
        </div>
        <div className="flex justify-between">
          <span>{TYPE_LABEL[order.type]}</span>
          <span>{order.table ? `Meja ${order.table.code}` : "Tanpa meja"}</span>
        </div>
        {order.customerName ? <p>Pelanggan: {order.customerName}</p> : null}
        {order.customerPhone ? <p>Telp: {order.customerPhone}</p> : null}
        {order.deliveryAddress ? <p>Antar: {order.deliveryAddress}</p> : null}

        <hr className="my-2 border-dashed border-black/40" />

        <table className="w-full">
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="align-top">
                <td className="w-5 pb-1">{item.qty}×</td>
                <td className="pb-1">
                  {item.nameSnapshot}
                  {item.optionName ? <span className="block pl-1">+ {item.optionName}</span> : null}
                  {item.note ? <span className="block pl-1 italic">Catatan: {item.note}</span> : null}
                </td>
                <td className="pb-1 text-right tabular-nums">
                  {formatIDR(item.priceSnapshot * item.qty)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <hr className="my-2 border-dashed border-black/40" />

        <dl className="space-y-0.5">
          {order.discountAmount > 0 ? (
            <>
              <Line label="Bruto" value={formatIDR(order.gross)} />
              <Line label={`Diskon${order.discountReason ? ` (${order.discountReason})` : ""}`} value={`-${formatIDR(order.discountAmount)}`} />
            </>
          ) : null}
          <Line label="Subtotal" value={formatIDR(order.subtotal)} />
          {order.service > 0 ? (
            <Line label={`Service ${order.servicePercent}%`} value={formatIDR(order.service)} />
          ) : null}
          {order.tax > 0 ? <Line label={`PPN ${order.taxPercent}%`} value={formatIDR(order.tax)} /> : null}
          <div className="mt-1 flex justify-between border-t border-black/40 pt-1 text-xs font-bold">
            <dt>TOTAL</dt>
            <dd className="tabular-nums">{formatIDR(order.total)}</dd>
          </div>
          {order.payments.map((payment) => (
            <Line
              key={payment.id}
              label={payment.method === "CASH" ? "Tunai" : "QRIS"}
              value={formatIDR(payment.amount)}
            />
          ))}
          {due > 0 ? <Line label="Sisa" value={formatIDR(due)} /> : null}
          {order.change ? <Line label="Kembali" value={formatIDR(order.change)} /> : null}
        </dl>

        <hr className="my-2 border-dashed border-black/40" />

        <footer className="text-center">
          <p>Terima kasih telah berkunjung.</p>
          <p className="mt-1 text-[10px]">Struk ini dicetak dari Kasir Resto.</p>
        </footer>
      </article>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
