import { requireStaff } from "@/lib/session";
import { getMenu } from "@/lib/menu";
import { formatIDR } from "@/lib/pricing";
import { ActionForm, SubmitButton } from "@/components/action-form";
import {
  createCategoryAction,
  createTableAction,
  deleteOptionAction,
  removeMenuItemPhotoAction,
  saveMenuItemAction,
  saveMenuItemPhotoAction,
  saveOptionAction,
  setStationAction,
  toggleMenuItemAction,
} from "@/app/actions/admin";
import { Card, SectionTitle } from "@/components/ui";
import { PHOTO_MIME } from "@/lib/photo";

export const instant = false;

export default async function AdminMenuPage() {
  await requireStaff(["OWNER"]);
  const menu = await getMenu();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-2xl text-ink">Menu & harga</h1>
        <p className="text-sm text-muted">
          Kategori menentukan stasiun cetak. Opsi menambahkan harga per pilihan (mis. Telur +5.000).
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="text-sm font-semibold">Kategori baru</h2>
          <ActionForm action={createCategoryAction} className="mt-3 flex flex-wrap gap-2">
            <input
              name="name"
              required
              placeholder="Nama kategori"
              aria-label="Nama kategori"
              className="h-10 flex-1 rounded-lg border border-line px-2 text-sm"
            />
            <select
              name="station"
              aria-label="Stasiun"
              className="h-10 rounded-lg border border-line px-2 text-sm"
            >
              <option value="KITCHEN">Dapur</option>
              <option value="BAR">Bar</option>
            </select>
            <SubmitButton size="sm">Tambah</SubmitButton>
          </ActionForm>
          {menu.length > 0 ? (
            <div className="mt-4 border-t border-line pt-3">
              <p className="eyebrow">Kategori aktif</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {menu.map((category) => (
                  <li
                    key={category.id}
                    className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-ink"
                  >
                    {category.name}
                    <span className="ml-1.5 text-muted">
                      {category.station === "BAR" ? "Bar" : "Dapur"} · {category.items.length}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold">Menu baru</h2>
          <ActionForm action={saveMenuItemAction} className="mt-3 grid gap-2 sm:grid-cols-2">
            <select
              name="categoryId"
              required
              aria-label="Kategori"
              className="h-10 rounded-lg border border-line px-2 text-sm"
            >
              {menu.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <input
              name="name"
              required
              placeholder="Nama menu"
              aria-label="Nama menu"
              className="h-10 rounded-lg border border-line px-2 text-sm"
            />
            <input
              name="price"
              type="number"
              min={0}
              step={500}
              required
              placeholder="Harga"
              aria-label="Harga"
              className="money h-10 rounded-lg border border-line px-2 text-sm"
            />
            <input
              name="description"
              placeholder="Deskripsi (opsional)"
              aria-label="Deskripsi"
              className="h-10 rounded-lg border border-line px-2 text-sm"
            />
            <div className="sm:col-span-2">
              <SubmitButton size="sm" block>
                Simpan menu
              </SubmitButton>
            </div>
          </ActionForm>
        </Card>
      </div>

      {menu.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted">Belum ada kategori. Tambahkan di atas.</Card>
      ) : null}

      <div className="space-y-4">
        {menu.map((category) => (
          <Card key={category.id} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper px-4 py-2.5">
              <div>
                <h2 className="text-sm font-semibold">{category.name}</h2>
                <p className="text-xs text-muted">{category.items.length} menu</p>
              </div>
              <ActionForm action={setStationAction} className="flex items-center gap-2">
                <input type="hidden" name="categoryId" value={category.id} />
                <label className="text-xs text-muted">
                  Stasiun
                  <select
                    name="station"
                    defaultValue={category.station}
                    className="ml-1 h-8 rounded-md border border-line bg-surface px-1.5 text-xs"
                  >
                    <option value="KITCHEN">Dapur</option>
                    <option value="BAR">Bar</option>
                  </select>
                </label>
                <SubmitButton size="sm" variant="secondary">
                  Simpan
                </SubmitButton>
              </ActionForm>
            </div>

            <ul className="divide-y divide-line">
              {category.items.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">
                        {item.name}{" "}
                        {!item.available ? (
                          <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[10px] font-medium text-danger">
                            habis
                          </span>
                        ) : null}
                      </p>
                      <p className="money text-xs text-muted">{formatIDR(item.price)}</p>
                    </div>
                    <ActionForm action={toggleMenuItemAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="available" value={item.available ? "0" : "1"} />
                      <SubmitButton size="sm" variant={item.available ? "ghost" : "secondary"}>
                        {item.available ? "Tandai habis" : "Tandai tersedia"}
                      </SubmitButton>
                    </ActionForm>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-paper px-3 py-2">
                    {item.imageUrl ? (
                      // ponytail: plain <img> keeps a broken blob from breaking layout; next/image when bandwidth matters.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={`Foto ${item.name}`}
                        className="h-[72px] w-24 shrink-0 rounded-md border border-line object-cover"
                      />
                    ) : (
                      <div className="flex h-[72px] w-24 shrink-0 items-center justify-center rounded-md border border-dashed border-line text-[10px] text-muted">
                        Tanpa foto
                      </div>
                    )}
                    <div className="min-w-[180px] flex-1 space-y-1">
                      <ActionForm action={saveMenuItemPhotoAction} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={item.id} />
                        <input
                          id={`photo-${item.id}`}
                          type="file"
                          name="file"
                          required
                          accept={PHOTO_MIME.join(",")}
                          aria-label={`Foto ${item.name}`}
                          className="sr-only"
                        />
                        <label
                          htmlFor={`photo-${item.id}`}
                          className="cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-ink"
                        >
                          {item.imageUrl ? "Ganti foto" : "Pilih foto"}
                        </label>
                        <SubmitButton size="sm" variant="secondary">
                          Simpan foto
                        </SubmitButton>
                        <span className="text-[11px] text-muted">JPG/PNG/WebP, maks 4 MB</span>
                      </ActionForm>
                      {item.imageUrl ? (
                        <ActionForm action={removeMenuItemPhotoAction}>
                          <input type="hidden" name="id" value={item.id} />
                          <SubmitButton size="sm" variant="ghost">
                            Hapus foto
                          </SubmitButton>
                        </ActionForm>
                      ) : null}
                    </div>
                  </div>

                  <details className="mt-2 rounded-lg border border-line bg-paper px-3 py-2">
                    <summary className="cursor-pointer text-xs font-medium text-muted hover:text-ink">
                      Ubah menu
                    </summary>
                    <ActionForm action={saveMenuItemAction} className="mt-2 grid gap-2 sm:grid-cols-2">
                      <input type="hidden" name="id" value={item.id} />
                      <select
                        name="categoryId"
                        defaultValue={category.id}
                        aria-label={`Kategori ${item.name}`}
                        className="h-10 rounded-lg border border-line bg-surface px-2 text-sm"
                      >
                        {menu.map((target) => (
                          <option key={target.id} value={target.id}>
                            {target.name}
                          </option>
                        ))}
                      </select>
                      <input
                        name="name"
                        defaultValue={item.name}
                        required
                        aria-label={`Nama menu ${item.name}`}
                        className="h-10 rounded-lg border border-line bg-surface px-2 text-sm"
                      />
                      <input
                        name="price"
                        type="number"
                        min={0}
                        step={500}
                        defaultValue={item.price}
                        required
                        aria-label={`Harga ${item.name}`}
                        className="money h-10 rounded-lg border border-line bg-surface px-2 text-sm"
                      />
                      <input
                        name="description"
                        defaultValue={item.description ?? ""}
                        placeholder="Deskripsi (opsional)"
                        aria-label={`Deskripsi ${item.name}`}
                        className="h-10 rounded-lg border border-line bg-surface px-2 text-sm"
                      />
                      <div className="sm:col-span-2">
                        <SubmitButton size="sm" variant="secondary" block>
                          Simpan perubahan
                        </SubmitButton>
                      </div>
                    </ActionForm>
                  </details>

                  {item.options.length > 0 ? (                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {item.options.map((option) => (
                        <li
                          key={option.id}
                          className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-2 py-1 text-xs"
                        >
                          <span>
                            {option.name}
                            {option.priceDelta ? ` +${formatIDR(option.priceDelta)}` : ""}
                          </span>
                          <ActionForm action={deleteOptionAction}>
                            <input type="hidden" name="id" value={option.id} />
                            <button
                              className="text-muted hover:text-danger"
                              aria-label={`Hapus opsi ${option.name}`}
                            >
                              ×
                            </button>
                          </ActionForm>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <ActionForm action={saveOptionAction} className="mt-2 flex flex-wrap gap-2">
                    <input type="hidden" name="menuItemId" value={item.id} />
                    <input
                      name="name"
                      required
                      placeholder="Opsi, mis. Telur"
                      aria-label={`Nama opsi untuk ${item.name}`}
                      className="h-9 flex-1 rounded-lg border border-line px-2 text-xs"
                    />
                    <input
                      name="priceDelta"
                      type="number"
                      min={0}
                      step={500}
                      placeholder="+Rp"
                      aria-label={`Harga opsi untuk ${item.name}`}
                      className="money h-9 w-24 rounded-lg border border-line px-2 text-xs"
                    />
                    <SubmitButton size="sm" variant="secondary">
                      + Opsi
                    </SubmitButton>
                  </ActionForm>
                </li>
              ))}
              {category.items.length === 0 ? (
                <li className="px-4 py-3 text-xs text-muted">Belum ada menu di kategori ini.</li>
              ) : null}
            </ul>
          </Card>
        ))}
      </div>

      <section>
        <SectionTitle title="Meja cepat" />
        <Card className="p-4">
          <ActionForm action={createTableAction} className="flex flex-wrap items-end gap-2">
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
            <SubmitButton size="sm">Tambah meja</SubmitButton>
          </ActionForm>
        </Card>
      </section>
    </div>
  );
}
