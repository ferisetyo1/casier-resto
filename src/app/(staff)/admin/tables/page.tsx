import Link from "next/link";
import { headers } from "next/headers";
import { requireStaff } from "@/lib/session";
import { listTables } from "@/lib/menu";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { createTableAction, regenerateQrAction } from "@/app/actions/admin";
import { CopyButton } from "@/components/copy-button";
import { Card } from "@/components/ui";

export const instant = false;

export default async function AdminTablesPage() {
  await requireStaff(["OWNER"]);
  const tables = await listTables();
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const proto = host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https";
  const base = `${proto}://${host}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-ink">Meja & QR</h1>
        <p className="text-sm text-muted">
          Setiap meja punya tautan self-order. Cetak QR dari halaman meja, atau salin tautannya.
        </p>
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Tambah meja</h2>
        <ActionForm action={createTableAction} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs font-medium text-muted">
            Kode meja
            <input
              name="code"
              required
              placeholder="A3"
              className="mt-1 h-10 w-24 rounded-lg border border-line px-2 text-sm uppercase"
            />
          </label>
          <label className="text-xs font-medium text-muted">
            Kursi
            <input
              name="seats"
              type="number"
              min={1}
              max={30}
              defaultValue={4}
              className="mt-1 h-10 w-20 rounded-lg border border-line px-2 text-sm"
            />
          </label>
          <SubmitButton size="sm">Tambah</SubmitButton>
        </ActionForm>
      </Card>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((table) => {
          const url = `${base}/${table.qrToken}`;
          return (
            <li key={table.id}>
              <Card className="flex h-full flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold">Meja {table.code}</p>
                    <p className="text-xs text-muted">
                      {table.seats} kursi · {table._count.orders} pesanan total
                    </p>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/qr/${table.qrToken}`}
                    alt={`QR self-order meja ${table.code}`}
                    width={84}
                    height={84}
                    className="rounded-md border border-line bg-white p-1"
                  />
                </div>
                <p className="mt-3 break-all rounded-lg bg-paper px-2 py-1.5 font-mono text-[10px] text-muted">
                  {url}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/${table.qrToken}`}
                    target="_blank"
                    className="rounded-md border border-line px-2 py-1 text-[11px] font-medium hover:bg-paper"
                  >
                    Buka
                  </Link>
                  <CopyButton value={url} />
                  <ActionForm action={regenerateQrAction} className="ml-auto">
                    <input type="hidden" name="id" value={table.id} />
                    <SubmitButton size="sm" variant="ghost" pendingLabel="…">
                      QR baru
                    </SubmitButton>
                  </ActionForm>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
