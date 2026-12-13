import { requireStaff } from "@/lib/session";
import { recentAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui";

export const instant = false;

const ACTION_LABEL: Record<string, string> = {
  "order.create": "Pesanan dibuat",
  "order.send": "Kirim ke dapur",
  "order.serve": "Disajikan",
  "order.pay": "Lunas",
  "order.partial-pay": "Bayar sebagian",
  "order.void": "Void",
  "order.discount": "Diskon",
  "order.move": "Pindah meja",
  "order.merge": "Gabung pesanan",
  "shift.open": "Buka shift",
  "shift.close": "Tutup shift",
  "settings.update": "Pengaturan",
  "menu.item.save": "Simpan menu",
  "menu.item.availability": "Ketersediaan menu",
  "menu.category.create": "Kategori baru",
  "staff.create": "Staf baru",
  "staff.update": "Ubah staf",
  "table.create": "Meja baru",
  "table.qr.regenerate": "QR baru",
};

export default async function AdminAuditPage() {
  await requireStaff(["OWNER"]);
  const rows = await recentAudit(100);
  const staff = await prisma.staff.findMany({ select: { id: true, name: true } });
  const names = new Map(staff.map((person) => [person.id, person.name]));
  const time = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short" });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Audit</h1>
        <p className="text-sm text-muted">100 aktivitas terakhir. Baris audit tidak bisa diubah.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Waktu</th>
                <th className="px-4 py-2 font-medium">Staf</th>
                <th className="px-4 py-2 font-medium">Aksi</th>
                <th className="px-4 py-2 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-muted">
                    Belum ada aktivitas.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-2 text-xs text-muted">
                      {time.format(row.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {row.staffId ? (names.get(row.staffId) ?? "—") : "sistem"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 font-medium">
                      {ACTION_LABEL[row.action] ?? row.action}
                    </td>
                    <td className="px-4 py-2 text-xs text-muted">{row.detail ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
