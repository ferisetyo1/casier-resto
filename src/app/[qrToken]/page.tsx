import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tableByToken } from "@/lib/menu";
import { getMenu } from "@/lib/menu";
import { getSettings } from "@/lib/settings";
import { GuestOrder } from "@/components/guest-order";
import { ServiceButtons } from "@/components/service-buttons";

export const instant = false;

export const metadata: Metadata = { title: "Pesan dari meja" };

export default async function GuestMenuPage({ params }: PageProps<"/[qrToken]">) {
  const { qrToken } = await params;
  const table = await tableByToken(qrToken);
  if (!table) notFound();

  const [menu, settings] = await Promise.all([getMenu({ onlyAvailable: true }), getSettings()]);

  return (
    <div>
      <div className="no-print border-b border-line bg-surface">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div>
            <p className="text-sm font-semibold">{settings.restaurantName}</p>
            <p className="text-xs text-muted">Meja {table.code}</p>
          </div>
          <div className="w-full max-w-xs">
            <ServiceButtons qrToken={qrToken} />
          </div>
        </div>
      </div>
      <GuestOrder
        qrToken={qrToken}
        tableCode={table.code}
        categories={menu}
        taxPercent={settings.taxPercent}
        servicePercent={settings.servicePercent}
      />
    </div>
  );
}
