import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { getMenu, listTables } from "@/lib/menu";
import { getSettings } from "@/lib/settings";
import { OrderBuilder } from "@/components/order-builder";

export const instant = false;

export default async function NewOrderPage({ searchParams }: PageProps<"/pos/new">) {
  await requireStaff(["CASHIER", "OWNER"]);
  const params = await searchParams;
  const tableParam = typeof params.table === "string" ? params.table : undefined;

  const [menu, tables, settings] = await Promise.all([getMenu({ onlyAvailable: true }), listTables(), getSettings()]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="display text-2xl text-ink">Pesanan baru</h1>
          <p className="text-sm text-muted">Pilih tipe pesanan, lalu ketuk menu.</p>
        </div>
        <Link href="/pos" className="text-sm font-medium text-muted hover:text-ink">
          ← Kembali
        </Link>
      </div>
      <OrderBuilder
        menu={menu}
        tables={tables}
        servicePercent={settings.servicePercent}
        taxPercent={settings.taxPercent}
        defaultTableId={tableParam}
      />
    </div>
  );
}
