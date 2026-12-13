import { requireStaff } from "@/lib/session";
import { listStaff } from "@/lib/staff";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { saveStaffAction } from "@/app/actions/admin";
import { Card } from "@/components/ui";
import { roleLabel } from "@/components/app-shell";

export const instant = false;

export default async function AdminStaffPage() {
  await requireStaff(["OWNER"]);
  const staff = await listStaff();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Staf & PIN</h1>
        <p className="text-sm text-muted">
          PIN 4–6 digit. Menonaktifkan staf langsung memutus aksesnya di semua perangkat.
        </p>
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Staf baru</h2>
        <ActionForm action={saveStaffAction} className="mt-3 grid gap-2 sm:grid-cols-4">
          <input
            name="name"
            required
            placeholder="Nama"
            aria-label="Nama staf baru"
            className="h-10 rounded-lg border border-line px-2 text-sm"
          />
          <select name="role" aria-label="Peran" className="h-10 rounded-lg border border-line px-2 text-sm">
            <option value="CASHIER">Kasir</option>
            <option value="KITCHEN">Dapur</option>
            <option value="OWNER">Pemilik</option>
          </select>
          <input
            name="pin"
            required
            inputMode="numeric"
            pattern="\d{4,6}"
            placeholder="PIN 4–6 digit"
            aria-label="PIN"
            className="h-10 rounded-lg border border-line px-2 text-sm"
          />
          <SubmitButton size="sm">Tambah staf</SubmitButton>
        </ActionForm>
      </Card>

      <ul className="space-y-3">
        {staff.map((person) => (
          <li key={person.id}>
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{person.name}</p>
                  <p className="text-xs text-muted">
                    {roleLabel(person.role)} · {person.active ? "aktif" : "nonaktif"}
                  </p>
                </div>
              </div>
              <ActionForm action={saveStaffAction} className="mt-3 grid gap-2 sm:grid-cols-5">
                <input type="hidden" name="id" value={person.id} />
                <input
                  name="name"
                  defaultValue={person.name}
                  aria-label={`Nama ${person.name}`}
                  className="h-10 rounded-lg border border-line px-2 text-sm"
                />
                <select
                  name="role"
                  defaultValue={person.role}
                  aria-label={`Peran ${person.name}`}
                  className="h-10 rounded-lg border border-line px-2 text-sm"
                >
                  <option value="CASHIER">Kasir</option>
                  <option value="KITCHEN">Dapur</option>
                  <option value="OWNER">Pemilik</option>
                </select>
                <input
                  name="pin"
                  inputMode="numeric"
                  placeholder="PIN baru (opsional)"
                  aria-label={`PIN baru ${person.name}`}
                  className="h-10 rounded-lg border border-line px-2 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-muted">
                  <input type="checkbox" name="active" value="1" defaultChecked={person.active} />
                  Aktif
                </label>
                <SubmitButton size="sm" variant="secondary">
                  Simpan
                </SubmitButton>
              </ActionForm>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
