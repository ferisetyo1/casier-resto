"use client";

import { useMemo, useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { createOrderAction } from "@/app/actions/orders";
import { computeTotals, formatIDR } from "@/lib/pricing";
import { cx } from "@/components/ui";
import type { MenuCategory } from "@/lib/menu";

type Line = {
  key: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  optionId: string | null;
  optionName: string | null;
  qty: number;
  note: string;
};

const TYPES = [
  { value: "DINE_IN", label: "Dine-in" },
  { value: "TAKEAWAY", label: "Takeaway" },
  { value: "DELIVERY", label: "Delivery" },
] as const;

export function OrderBuilder({
  menu,
  tables,
  servicePercent,
  taxPercent,
  defaultTableId,
}: {
  menu: MenuCategory[];
  tables: { id: string; code: string; seats: number }[];
  servicePercent: number;
  taxPercent: number;
  defaultTableId?: string;
}) {
  const [type, setType] = useState<(typeof TYPES)[number]["value"]>(
    defaultTableId ? "DINE_IN" : "TAKEAWAY",
  );
  const [tableId, setTableId] = useState(defaultTableId ?? tables[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [optionFor, setOptionFor] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return menu;
    return menu
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => item.name.toLowerCase().includes(term)),
      }))
      .filter((category) => category.items.length > 0);
  }, [menu, search]);

  const totals = computeTotals(
    lines.map((line) => ({ price: line.unitPrice, qty: line.qty })),
    { servicePercent: type === "DINE_IN" ? servicePercent : 0, taxPercent },
  );

  function addLine(
    item: MenuCategory["items"][number],
    option?: { id: string; name: string; priceDelta: number },
  ) {
    const key = `${item.id}:${option?.id ?? "-"}`;
    setLines((current) => {
      const found = current.find((line) => line.key === key);
      if (found) {
        return current.map((line) => (line.key === key ? { ...line, qty: line.qty + 1 } : line));
      }
      return [
        ...current,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          unitPrice: item.price + (option?.priceDelta ?? 0),
          optionId: option?.id ?? null,
          optionName: option?.name ?? null,
          qty: 1,
          note: "",
        },
      ];
    });
    setOptionFor(null);
  }

  function changeQty(key: string, delta: number) {
    setLines((current) =>
      current
        .map((line) => (line.key === key ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0),
    );
  }

  const payload = lines.map((line) => ({
    menuItemId: line.menuItemId,
    optionId: line.optionId,
    qty: line.qty,
    note: line.note,
  }));

  return (
    <ActionForm action={createOrderAction}>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="tableId" value={type === "DINE_IN" ? tableId : ""} />
      <input type="hidden" name="items" value={JSON.stringify(payload)} />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              {TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={type === option.value}
                  onClick={() => setType(option.value)}
                  className={cx(
                    "h-10 rounded-lg px-3 text-sm font-medium transition-colors",
                    type === option.value
                      ? "bg-ink text-white"
                      : "border border-line bg-surface text-ink hover:bg-neutral-soft",
                  )}
                >
                  {option.label}
                </button>
              ))}
              <div className="ml-auto flex gap-2">
                {type === "DINE_IN" ? (
                  <label className="flex items-center gap-2 text-sm text-muted">
                    <span className="sr-only">Meja</span>
                    <select
                      value={tableId}
                      onChange={(event) => setTableId(event.target.value)}
                      className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
                    >
                      {tables.map((table) => (
                        <option key={table.id} value={table.id}>
                          Meja {table.code}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            </div>

            {type === "DELIVERY" ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  name="customerName"
                  placeholder="Nama pelanggan"
                  className="h-11 rounded-lg border border-line px-3 text-sm"
                  aria-label="Nama pelanggan"
                />
                <input
                  name="customerPhone"
                  inputMode="tel"
                  placeholder="Nomor telepon"
                  className="h-11 rounded-lg border border-line px-3 text-sm"
                  aria-label="Nomor telepon"
                />
                <input
                  name="deliveryAddress"
                  placeholder="Alamat antar"
                  className="h-11 rounded-lg border border-line px-3 text-sm sm:col-span-2"
                  aria-label="Alamat antar"
                />
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-line bg-surface">
            <div className="border-b border-line p-3">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari menu…"
                aria-label="Cari menu"
                className="h-11 w-full rounded-lg border border-line bg-paper px-3 text-sm"
              />
            </div>
            <div className="divide-y divide-line">
              {filtered.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted">Menu tidak ditemukan.</p>
              ) : (
                filtered.map((category) => (
                  <section key={category.id} className="p-3">
                    <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                      {category.name}
                      <span className="ml-2 rounded bg-neutral-soft px-1.5 py-0.5 text-[10px] font-medium text-ink">
                        {category.station === "BAR" ? "Bar" : "Dapur"}
                      </span>
                    </h3>
                    <ul className="space-y-1">
                      {category.items.map((item) => (
                        <li key={item.id}>
                          <div className="rounded-lg hover:bg-paper">
                            <button
                              type="button"
                              onClick={() =>
                                item.options.length > 0 ? setOptionFor(item.id) : addLine(item)
                              }
                              className="flex w-full items-center justify-between gap-3 px-2 py-3 text-left"
                            >
                              <span>
                                <span className="block text-sm font-medium text-ink">{item.name}</span>
                                {item.options.length > 0 ? (
                                  <span className="text-xs text-muted">
                                    {item.options.length} pilihan
                                  </span>
                                ) : null}
                              </span>
                              <span className="money shrink-0 text-sm text-muted">
                                {formatIDR(item.price)}
                              </span>
                            </button>
                            {optionFor === item.id ? (
                              <div className="flex flex-wrap gap-2 px-2 pb-3">
                                {item.options.map((option) => (
                                  <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => addLine(item, option)}
                                    className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-brand hover:text-brand"
                                  >
                                    {option.name}
                                    {option.priceDelta
                                      ? ` +${formatIDR(option.priceDelta).replace("Rp", "").trim()}`
                                      : ""}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-sm font-semibold">Pesanan baru</h2>
              <span className="text-xs text-muted">{lines.length} item</span>
            </div>
            <ul className="max-h-72 divide-y divide-line overflow-auto">
              {lines.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-muted">
                  Pilih menu untuk mulai.
                </li>
              ) : (
                lines.map((line) => (
                  <li key={line.key} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{line.name}</p>
                        {line.optionName ? (
                          <p className="text-xs text-muted">{line.optionName}</p>
                        ) : null}
                      </div>
                      <p className="money text-sm">{formatIDR(line.unitPrice * line.qty)}</p>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Kurangi ${line.name}`}
                        onClick={() => changeQty(line.key, -1)}
                        className="size-8 rounded-md border border-line text-sm hover:bg-paper"
                      >
                        −
                      </button>
                      <span className="money w-8 text-center text-sm">{line.qty}</span>
                      <button
                        type="button"
                        aria-label={`Tambah ${line.name}`}
                        onClick={() => changeQty(line.key, 1)}
                        className="size-8 rounded-md border border-line text-sm hover:bg-paper"
                      >
                        +
                      </button>
                      <input
                        value={line.note}
                        onChange={(event) =>
                          setLines((current) =>
                            current.map((row) =>
                              row.key === line.key ? { ...row, note: event.target.value } : row,
                            ),
                          )
                        }
                        placeholder="Catatan"
                        aria-label={`Catatan untuk ${line.name}`}
                        className="ml-auto h-8 w-28 rounded-md border border-line px-2 text-xs"
                      />
                    </div>
                  </li>
                ))
              )}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-4 py-3 text-sm">
              <Row label="Subtotal" value={totals.subtotal} />
              {totals.service > 0 ? <Row label="Service" value={totals.service} /> : null}
              {totals.tax > 0 ? <Row label="PPN" value={totals.tax} /> : null}
              <div className="flex items-center justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="money">{formatIDR(totals.total)}</dd>
              </div>
            </dl>
            <div className="border-t border-line p-3">
              <SubmitButton block pendingLabel="Menyimpan…">
                Buat pesanan
              </SubmitButton>
              <p className="mt-2 text-center text-[11px] text-muted">
                Pesanan tersimpan sebagai draft, lalu dikirim ke dapur dari halaman pesanan.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </ActionForm>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-muted">
      <dt>{label}</dt>
      <dd className="money">{formatIDR(value)}</dd>
    </div>
  );
}
