import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { getOrder } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { PrintButton } from "@/components/auto-refresh";

export const instant = false;

export default async function KitchenTicketPage({
  params,
  searchParams,
}: PageProps<"/print/kitchen/[id]">) {
  await requireStaff(["KITCHEN", "CASHIER", "OWNER"]);
  const { id } = await params;
  const query = await searchParams;
  const station = query.station === "BAR" || query.station === "KITCHEN" ? query.station : null;

  const [order, settings] = await Promise.all([getOrder(id), getSettings()]);
  if (!order) notFound();

  const items = station ? order.items.filter((item) => item.station === station) : order.items;
  const stamp = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(order.sentAt ?? order.createdAt);

  return (
    <div className="min-h-dvh bg-neutral-soft py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[80mm] justify-between gap-2 px-2">
        <Link href="/kitchen" className="text-sm font-medium text-muted hover:text-ink">
          ← Dapur
        </Link>
        <PrintButton label="Cetak tiket" />
      </div>

      <article className="mx-auto max-w-[80mm] bg-white p-4 font-mono text-[11px] leading-snug text-black shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="border-b border-black pb-1">
          <p className="text-xs font-bold uppercase">{settings.restaurantName} · Tiket Dapur</p>
          <p className="text-sm font-bold">{order.code}</p>
          <p>
            {order.table ? `Meja ${order.table.code}` : "Takeaway"} · {stamp}
          </p>
          {order.customerName ? <p>Nama: {order.customerName}</p> : null}
          {station ? <p className="font-bold">Stasiun: {station === "BAR" ? "Bar" : "Dapur"}</p> : null}
        </header>

        <ul className="mt-2 space-y-1.5">
          {items.map((item) => (
            <li key={item.id} className="border-b border-dashed border-black/30 pb-1.5">
              <p className="text-sm font-bold">
                {item.qty}× {item.nameSnapshot}
              </p>
              {item.optionName ? <p>+ {item.optionName}</p> : null}
              {item.note ? <p className="font-bold">CATATAN: {item.note}</p> : null}
              <p className="text-[10px] uppercase">{item.station === "BAR" ? "Bar" : "Dapur"}</p>
            </li>
          ))}
        </ul>

        {order.note ? <p className="mt-2 font-bold">Catatan pesanan: {order.note}</p> : null}

        <p className="mt-3 border-t border-black pt-1 text-[10px]">
          Cetak ulang tidak mengubah status. Tandai siap di layar dapur.
        </p>
      </article>
    </div>
  );
}
