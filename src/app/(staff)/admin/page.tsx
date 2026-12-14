import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { getDailyReport } from "@/lib/report";
import { formatIDR } from "@/lib/pricing";
import { Card, Money, SectionTitle, Stat } from "@/components/ui";

export const instant = false;

const LINKS = [
  { href: "/admin/menu", label: "Menu & harga", body: "Kategori, item, opsi, stasiun." },
  { href: "/admin/tables", label: "Meja & QR", body: "Tambah meja, unduh QR self-order." },
  { href: "/admin/staff", label: "Staf & PIN", body: "Peran, PIN, status aktif." },
  { href: "/admin/report", label: "Laporan harian", body: "Omzet, metode bayar, selisih shift." },
  { href: "/admin/audit", label: "Audit", body: "Void, diskon, pembayaran, perubahan." },
  { href: "/admin/settings", label: "Pengaturan", body: "Nama resto, service, PPN." },
];

export default async function AdminPage() {
  await requireStaff(["OWNER"]);
  const report = await getDailyReport();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-2xl text-ink">Kelola</h1>
        <p className="text-sm text-muted">Ringkasan hari ini, {report.dayKey} (Asia/Jakarta).</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Omzet" value={formatIDR(report.revenue)} hint={`${report.paidOrders} pesanan lunas`} />
        <Stat label="Rata-rata / pesanan" value={formatIDR(report.paidOrders ? Math.round(report.revenue / report.paidOrders) : 0)} />
        <Stat label="Pesanan aktif" value={report.openOrders} hint="Belum lunas" />
        <Stat label="Diskon" value={formatIDR(report.discount)} hint={`Service ${formatIDR(report.service)} · PPN ${formatIDR(report.tax)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <SectionTitle title="Pintasan" />
          <ul className="grid gap-2 sm:grid-cols-2">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block rounded-2xl border border-line bg-surface p-4 hover:border-brand/40"
                >
                  <p className="text-sm font-semibold">{link.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{link.body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <div>
            <SectionTitle title="Menu terlaris" count={report.topItems.length} />
            <Card className="p-4">
              {report.topItems.length === 0 ? (
                <p className="text-sm text-muted">Belum ada penjualan hari ini.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {report.topItems.map((item) => (
                    <li key={item.name} className="flex justify-between">
                      <span>{item.name}</span>
                      <span className="money text-muted">{item.qty}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div>
            <SectionTitle title="Metode bayar" />
            <Card className="divide-y divide-line">
              {report.byMethod.map((method) => (
                <div key={method.method} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span>
                    {method.method === "CASH" ? "Tunai" : "QRIS"}{" "}
                    <span className="text-xs text-muted">({method.count})</span>
                  </span>
                  <Money value={method.amount} />
                </div>
              ))}
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
