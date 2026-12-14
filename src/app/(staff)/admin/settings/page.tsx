import { requireStaff } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { saveSettingsAction } from "@/app/actions/admin";
import { Card } from "@/components/ui";

export const instant = false;

export default async function AdminSettingsPage() {
  await requireStaff(["OWNER"]);
  const settings = await getSettings();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-ink">Pengaturan</h1>
        <p className="text-sm text-muted">
          Service dan PPN disalin ke pesanan saat dibuat, jadi mengubahnya tidak mengubah struk lama.
        </p>
      </div>

      <Card className="max-w-xl p-5">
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
          <label className="block text-sm font-medium">
            Telepon
            <input
              name="phone"
              defaultValue={settings.phone}
              className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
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
    </div>
  );
}
