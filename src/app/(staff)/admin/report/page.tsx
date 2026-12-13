import { requireStaff } from "@/lib/session";
import { getDailyReport } from "@/lib/report";
import { formatIDR } from "@/lib/pricing";
import { Card, Money, SectionTitle, Stat } from "@/components/ui";

export const instant = false;

export default async function AdminReportPage() {
  await requireStaff(["OWNER"]);
  const report = await getDailyReport();
  const time = new Intl.DateTimeFormat("id-ID", { timeStyle: "short" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Laporan harian</h1>
        <p className="text-sm text-muted">{report.dayKey} · Asia/Jakarta</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Bruto" value={formatIDR(report.gross)} hint={`${report.paidOrders} pesanan lunas`} />
        <Stat label="Diskon" value={formatIDR(report.discount)} />
        <Stat label="Service + PPN" value={formatIDR(report.service + report.tax)} hint={`Service ${formatIDR(report.service)} · PPN ${formatIDR(report.tax)}`} />
        <Stat label="Omzet bersih" value={formatIDR(report.revenue)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <SectionTitle title="Metode bayar" />
          <Card className="divide-y divide-line">
            {report.byMethod.map((method) => (
              <div key={method.method} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>
                  {method.method === "CASH" ? "Tunai" : "QRIS"}{" "}
                  <span className="text-xs text-muted">{method.count} pesanan</span>
                </span>
                <Money value={method.amount} />
              </div>
            ))}
          </Card>

          <SectionTitle title="Void hari ini" count={report.voided.length} />
          <Card className="divide-y divide-line">
            {report.voided.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted">Tidak ada void.</p>
            ) : (
              report.voided.map((row) => (
                <div key={`${row.code}-${row.at.toISOString()}`} className="px-4 py-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="money font-medium">{row.code}</span>
                    <Money value={row.total} muted />
                  </div>
                  <p className="text-xs text-danger">
                    {row.reason ?? "tanpa alasan"} · {time.format(row.at)}
                  </p>
                </div>
              ))
            )}
          </Card>
        </section>

        <section>
          <SectionTitle title="Selisih shift" count={report.shifts.length} />
          <Card className="divide-y divide-line">
            {report.shifts.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted">Belum ada shift ditutup hari ini.</p>
            ) : (
              report.shifts.map((shift) => (
                <div key={shift.id} className="px-4 py-2.5 text-sm">
                  <div className="flex justify-between">
                    <span>Shift {shift.closedAt ? time.format(shift.closedAt) : "—"}</span>
                    <span
                      className={
                        shift.difference === 0 ? "money text-ok" : "money font-medium text-danger"
                      }
                    >
                      {formatIDR(shift.difference ?? 0)}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    Modal {formatIDR(shift.openingCash)} · diharapkan{" "}
                    {formatIDR(shift.expectedCash ?? 0)} · dihitung{" "}
                    {formatIDR(shift.closingCash ?? 0)}
                  </p>
                </div>
              ))
            )}
          </Card>

          <SectionTitle title="Menu terlaris" count={report.topItems.length} />
          <Card className="divide-y divide-line">
            {report.topItems.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted">Belum ada penjualan.</p>
            ) : (
              report.topItems.map((item) => (
                <div key={item.name} className="flex justify-between px-4 py-2.5 text-sm">
                  <span>{item.name}</span>
                  <span className="money text-muted">{item.qty}×</span>
                </div>
              ))
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
