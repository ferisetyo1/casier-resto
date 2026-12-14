"use client";

import { useActionState, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { addItemsAction } from "@/app/actions/orders";
import { computeTotals, formatIDR } from "@/lib/pricing";
import { cx } from "@/components/ui";
import type { MenuCategory } from "@/lib/menu";
import type { ActionState } from "@/app/actions/types";

type Line = {
  key: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  optionId: string | null;
  optionName: string | null;
  qty: number;
};

export function AddItems({
  orderId,
  menu,
  taxPercent,
}: {
  orderId: string;
  menu: MenuCategory[];
  taxPercent: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await addItemsAction(previous, formData);
      if (!result.error) {
        setLines([]);
        setOpen(false);
        router.refresh();
      }
      return result;
    },
    {},
  );

  const visible = useMemo(() => {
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
    { servicePercent: 0, taxPercent },
  );

  function add(item: MenuCategory["items"][number], option?: { id: string; name: string; priceDelta: number }) {
    const key = `${item.id}:${option?.id ?? "-"}`;
    setPrompt(null);
    setLines((current) => {
      const found = current.find((line) => line.key === key);
      if (found) return current.map((line) => (line.key === key ? { ...line, qty: line.qty + 1 } : line));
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
        },
      ];
    });
  }

  const payload = lines.map((line) => ({
    menuItemId: line.menuItemId,
    optionId: line.optionId,
    qty: line.qty,
  }));

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-10 w-full rounded-lg border border-dashed border-line text-sm font-medium text-muted hover:border-brand hover:text-brand"
      >
        + Tambah item
      </button>
    );
  }

  return (
    <form action={formAction} className="rounded-2xl border border-line bg-paper p-3">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="items" value={JSON.stringify(payload)} />
      <div className="flex items-center justify-between gap-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari menu…"
          aria-label="Cari menu"
          className="h-10 flex-1 rounded-lg border border-line bg-surface px-3 text-sm"
        />
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted hover:text-ink">
          Batal
        </button>
      </div>
      <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-line bg-surface">
        {visible.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted">Menu tidak ditemukan.</p>
        ) : (
          visible.map((category) => (
            <div key={category.id} className="border-b border-line last:border-0">
              <p className="bg-paper px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                {category.name}
              </p>
              <ul>
                {category.items.map((item) => (
                  <li key={item.id}>
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-10 shrink-0 rounded-md border border-line object-cover"
                        />
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          item.options.length > 0 ? setPrompt(item.id) : add(item)
                        }
                        className="flex-1 text-left text-sm hover:text-brand"
                      >
                        {item.name}
                      </button>
                      <span className="money text-xs text-muted">{formatIDR(item.price)}</span>
                    </div>
                    {prompt === item.id ? (
                      <div className="flex flex-wrap gap-1.5 px-3 pb-2">
                        {item.options.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => add(item, option)}
                            className="rounded-full border border-line px-2.5 py-1 text-xs hover:border-brand hover:text-brand"
                          >
                            {option.name}
                            {option.priceDelta ? ` +${formatIDR(option.priceDelta)}` : ""}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>

      {lines.length > 0 ? (
        <div className="mt-2 space-y-1 rounded-lg bg-surface p-2 text-xs">
          {lines.map((line) => (
            <div key={line.key} className="flex items-center justify-between gap-2">
              <span className="truncate">
                {line.qty}× {line.name}
                {line.optionName ? ` (${line.optionName})` : ""}
              </span>
              <span className="money">{formatIDR(line.unitPrice * line.qty)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-line pt-1 font-semibold">
            <span>Total tambahan</span>
            <span className="money">{formatIDR(totals.total)}</span>
          </div>
        </div>
      ) : null}

      {state.error ? (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || lines.length === 0}
        className={cx(
          "mt-2 h-10 w-full rounded-lg bg-brand text-sm font-medium text-white hover:bg-brand-strong",
          (pending || lines.length === 0) && "opacity-50",
        )}
      >
        {pending ? "Menyimpan…" : "Tambahkan ke pesanan"}
      </button>
    </form>
  );
}
