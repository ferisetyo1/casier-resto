import Link from "next/link";
import { notFound } from "next/navigation";
import { getGuestOrder } from "@/lib/orders";
import { tableByToken } from "@/lib/menu";
import { formatIDR } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/order-status";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServiceButtons } from "@/components/service-buttons";

export const instant = false;

export default async function GuestStatusPage({
  params,
}: PageProps<"/[qrToken]/status/[id]">) {
  const { qrToken, id } = await params;
  const table = await tableByToken(qrToken);
  if (!table) notFound();
  const order = await getGuestOrder(qrToken, id);
  if (!order) notFound();

  const steps = ["OPEN", "QUEUED", "PREPARING", "READY", "SERVED", "PAID"] as const;
  const currentStep = order.status === "VOID" ? -1 : steps.indexOf(order.status as (typeof steps)[number]);

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 py-6">
      <AutoRefresh intervalMs={6000} />
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Meja {table.code}</p>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <h1 className="money text-xl font-semibold">{order.code}</h1>
        <span className="text-sm text-muted">{STATUS_LABEL[order.status]}</span>
      </div>

      {order.status === "VOID" ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Pesanan ini dibatalkan. Silakan buat pesanan baru atau hubungi pelayan.
        </p>
      ) : (
        <ol className="mt-5 space-y-2">
          {steps.map((step, index) => (
            <li key={step} className="flex items-center gap-2 text-sm">
              <span
                aria-hidden
                className={
                  index <= currentStep
                    ? "grid size-5 place-items-center rounded-full bg-ok text-[10px] text-white"
                    : "grid size-5 place-items-center rounded-full border border-line text-[10px] text-muted"
                }
              >
                {index <= currentStep ? "✓" : index + 1}
              </span>
              <span className={index <= currentStep ? "font-medium" : "text-muted"}>
                {STATUS_LABEL[step]}
              </span>
            </li>
          ))}
        </ol>
      )}

      <ul className="mt-5 divide-y divide-line rounded-2xl border border-line bg-surface">
        {order.items.map((item, index) => (
          <li key={`${item.nameSnapshot}-${index}`} className="flex items-start justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium">
                {item.qty}× {item.nameSnapshot}
              </p>
              {item.optionName ? <p className="text-xs text-muted">{item.optionName}</p> : null}
              {item.note ? <p className="text-xs text-muted">“{item.note}”</p> : null}
            </div>
            <span className="text-xs text-muted">{item.status === "READY" ? "siap" : "diproses"}</span>
          </li>
        ))}
        <li className="flex items-center justify-between px-4 py-3 text-base font-semibold">
          <span>Total</span>
          <span className="money">{formatIDR(order.total)}</span>
        </li>
      </ul>

      <p className="mt-3 text-xs text-muted">Bayar di kasir. Struk diberikan setelah pembayaran.</p>

      <div className="mt-6">
        <ServiceButtons qrToken={qrToken} />
      </div>

      <div className="mt-6 flex gap-3 text-sm">
        <Link href={`/${qrToken}`} className="font-medium text-brand hover:underline">
          Pesan lagi
        </Link>
      </div>
    </div>
  );
}
