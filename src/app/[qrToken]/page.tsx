import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tableByToken } from "@/lib/menu";
import { getMenu } from "@/lib/menu";
import { getSettings } from "@/lib/settings";
import { GuestOrder } from "@/components/guest-order";
import { ServiceButtons } from "@/components/service-buttons";
import { SiteFooter } from "@/components/site-footer";
import { CURRENT_VERSION } from "@/lib/changelog";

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
        <div className="mx-auto flex max-w-2xl flex-wrap items-end justify-between gap-3 px-4 py-4 lg:max-w-5xl">
          <div>
            <p className="eyebrow">Pesan dari meja</p>
            <h1 className="display mt-1 text-[26px] leading-tight text-ink">{settings.restaurantName}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted">
              <span className="whitespace-nowrap rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong">
                Meja {table.code}
              </span>
              <span>Pilih hidangan, pesanan langsung ke dapur.</span>
            </p>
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
      <div className="mx-auto max-w-2xl px-4 pb-24 lg:max-w-5xl">
        <SiteFooter version={CURRENT_VERSION} />
      </div>
    </div>
  );
}
