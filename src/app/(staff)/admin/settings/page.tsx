import { requireStaff } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { saveSettingsAction } from "@/app/actions/admin";
import { Card } from "@/components/ui";
import { computeTotals, formatIDR } from "@/lib/pricing";

export const instant = false;

export default async function AdminSettingsPage() {
  await requireStaff(["OWNER"]);
  const settings = await getSettings();
  const sample = computeTotals([{ price: 100000, qty: 1 }], {
    servicePercent: settings.servicePercent,
    taxPercent: settings.taxPercent,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-ink">Pengaturan</h1>
        <p className="text-sm text-muted">
          Service dan PPN disalin ke pesanan saat dibuat, jadi mengubahnya tidak mengubah struk lama.
        </p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="p-5">
        <ActionForm action={saveSettingsAction} className="space-y-3">
          <label className="block text-sm font-medium">
            Nama restoran
            <input
              name="restaurantName"
              defaultValue={settings.restaurantName}
              required
              className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
            />
          </label>
          <label className="block text-sm font-medium">
            Alamat
            <input
              name="address"
              defaultValue={settings.address}
              className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-medium">
              Telepon
              <input
                name="phone"
                defaultValue={settings.phone}
                className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              Service (%)
              <input
                name="servicePercent"
                type="number"
                min={0}
                max={100}
                step={0.5}
                defaultValue={settings.servicePercent}
                className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
              />
            </label>
            <label className="block text-sm font-medium">
              PPN (%)
              <input
                name="taxPercent"
                type="number"
                min={0}
                max={100}
                step={0.5}
                defaultValue={settings.taxPercent}
                className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
              />
            </label>
          </div>
          <SubmitButton block>Simpan pengaturan</SubmitButton>
        </ActionForm>
      </Card>

      <Card className="p-5">
        <p className="eyebrow">Pratinjau hitungan</p>
        <p className="mt-1 text-xs text-muted">Contoh pesanan Rp 100.000 dengan tarif di samping.</p>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Subtotal</dt>
            <dd className="money">{formatIDR(sample.subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Service {settings.servicePercent}%</dt>
            <dd className="money">{formatIDR(sample.service)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">PPN {settings.taxPercent}%</dt>
            <dd className="money">{formatIDR(sample.tax)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="money">{formatIDR(sample.total)}</dd>
          </div>
        </dl>
      </Card>
      </div>
    </div>
  );
}
