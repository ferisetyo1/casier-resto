"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  note: string;
  qty: number;
};

export function GuestOrder({
  qrToken,
  tableCode,
  categories,
  taxPercent,
  servicePercent,
}: {
  qrToken: string;
  tableCode: string;
  categories: MenuCategory[];
  taxPercent: number;
  servicePercent: number;
}) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientRef] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `ref-${Math.random().toString(36).slice(2)}`,
  );
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // Cart sheet behaves like a modal: focus moves in, Escape closes, focus returns.
  useEffect(() => {
    if (!sheetOpen) return;
    const opener = triggerRef.current;
    sheetRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus();
    };
  }, [sheetOpen]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return categories
      .filter((category) => activeCategory === "all" || category.id === activeCategory)
      .map((category) => ({
        ...category,
        items: term
          ? category.items.filter((item) => item.name.toLowerCase().includes(term))
          : category.items,
      }))
      .filter((category) => category.items.length > 0);
  }, [categories, activeCategory, search]);

  const totals = computeTotals(
    lines.map((line) => ({ price: line.unitPrice, qty: line.qty })),
    { servicePercent, taxPercent },
  );

  function add(item: MenuCategory["items"][number], option?: { id: string; name: string; priceDelta: number }) {
    const key = `${item.id}:${option?.id ?? "-"}`;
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
          note: "",
          qty: 1,
        },
      ];
    });
  }

  function setNote(key: string, note: string) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, note } : line)));
  }

  function changeQty(key: string, delta: number) {
    setLines((current) =>
      current
        .map((line) => (line.key === key ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0),
    );
  }

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/self-order/${qrToken}`, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": clientRef },
        body: JSON.stringify({
          name,
          clientRef,
          items: lines.map((line) => ({
            menuItemId: line.menuItemId,
            optionId: line.optionId,
            qty: line.qty,
            note: line.note.trim() || null,
          })),
        }),
      });
      const data = (await response.json()) as { orderId?: string; error?: string };
      if (!response.ok || !data.orderId) throw new Error(data.error ?? "Pesanan gagal dikirim");
      router.push(`/${qrToken}/status/${data.orderId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pesanan gagal dikirim");
      setPending(false);
    }
  }

  const count = lines.reduce((sum, line) => sum + line.qty, 0);

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-10 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto max-w-2xl px-4 py-3 lg:max-w-5xl">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Chip active={activeCategory === "all"} onClick={() => setActiveCategory("all")}>
              Semua
            </Chip>
            {categories.map((category) => (
              <Chip
                key={category.id}
                active={activeCategory === category.id}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.name}
              </Chip>
            ))}
          </div>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari menu…"
            aria-label="Cari menu"
            className="mt-2 h-11 w-full rounded-2xl border border-line bg-surface px-3.5 text-sm shadow-[0_1px_2px_rgba(26,23,19,0.03)] placeholder:text-muted/70"
          />
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-5 lg:max-w-5xl">
        {visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm text-muted">
            Menu tidak ditemukan.
          </p>
        ) : (
          visible.map((category) => (
            <section key={category.id}>
              <h2 className="eyebrow mb-2 flex items-center gap-3">
                {category.name}
                <span aria-hidden className="h-px flex-1 bg-line" />
              </h2>
              <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
                {category.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(26,23,19,0.04),0_12px_24px_-24px_rgba(26,23,19,0.5)]"
                  >
                    {item.imageUrl ? (
                      // ponytail: plain <img> keeps a broken blob from breaking layout; next/image when bandwidth matters.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="w-24 shrink-0 self-stretch object-cover sm:w-36"
                      />
                    ) : (
                      <div
                        aria-hidden
                        className="flex w-24 shrink-0 items-center justify-center self-stretch bg-paper text-muted/60 sm:w-36"
                      >
                        <UtensilsGlyph />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-3 sm:p-4">
                      <div>
                        <p className="text-sm font-semibold text-ink">{item.name}</p>
                        {item.description ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{item.description}</p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="money text-[15px] font-semibold text-ink">{formatIDR(item.price)}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {item.options.length > 0 ? (
                            item.options.map((option) => (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => add(item, option)}
                                className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-strong"
                              >
                                {option.name}
                                {option.priceDelta ? ` +${formatIDR(option.priceDelta)}` : ""}
                              </button>
                            ))
                          ) : (
                            <button
                              type="button"
                              onClick={() => add(item)}
                              className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-strong"
                            >
                              Tambah
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>

      {count > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 p-3 shadow-[0_-8px_28px_-16px_rgba(26,23,19,0.35)] backdrop-blur">
          <div className="mx-auto flex max-w-2xl items-center gap-3 lg:max-w-5xl">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setSheetOpen((open) => !open)}
              className="flex-1 rounded-xl border border-line px-4 py-2.5 text-left transition-colors hover:bg-paper"
              aria-expanded={sheetOpen}
            >
              <span className="block text-xs text-muted">{count} item</span>
              <span className="money block text-base font-semibold">{formatIDR(totals.total)}</span>
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="h-12 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(26,23,19,0.2)] transition-colors hover:bg-brand-strong"
            >
              Lihat pesanan
            </button>
          </div>
        </div>
      ) : null}

      {sheetOpen ? (
        <div className="fixed inset-0 z-30 flex items-end bg-ink/40" role="dialog" aria-modal="true" aria-label="Keranjang">
          <div
            ref={sheetRef}
            tabIndex={-1}
            className="max-h-[85vh] w-full overflow-auto rounded-t-2xl bg-surface p-4 outline-none"
          >
            <div className="mx-auto max-w-2xl lg:max-w-5xl">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Pesanan meja {tableCode}</h2>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-paper"
                >
                  Tutup
                </button>
              </div>
              <ul className="mt-3 divide-y divide-line">
                {lines.map((line) => (
                  <li key={line.key} className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{line.name}</p>
                        {line.optionName ? <p className="text-xs text-muted">{line.optionName}</p> : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Kurangi ${line.name}`}
                          onClick={() => changeQty(line.key, -1)}
                          className="size-11 rounded-md border border-line"
                        >
                          −
                        </button>
                        <span className="money w-7 text-center text-sm">{line.qty}</span>
                        <button
                          type="button"
                          aria-label={`Tambah ${line.name}`}
                          onClick={() => changeQty(line.key, 1)}
                          className="size-11 rounded-md border border-line"
                        >
                          +
                        </button>
                      </div>
                      <p className="money w-24 text-right text-sm">
                        {formatIDR(line.unitPrice * line.qty)}
                      </p>
                    </div>
                    <input
                      value={line.note}
                      onChange={(event) => setNote(line.key, event.target.value)}
                      placeholder="Catatan (mis. tanpa sambal)"
                      aria-label={`Catatan untuk ${line.name}`}
                      maxLength={140}
                      className="mt-2 h-10 w-full rounded-md border border-line px-2 text-xs"
                    />
                  </li>
                ))}
              </ul>

              <label className="mt-4 block text-sm font-medium" htmlFor="guest-name">
                Nama (opsional)
              </label>
              <input
                id="guest-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nama di meja"
                className="mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm"
              />

              <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
                <div className="flex justify-between text-muted">
                  <dt>Subtotal</dt>
                  <dd className="money">{formatIDR(totals.subtotal)}</dd>
                </div>
                {totals.service > 0 ? (
                  <div className="flex justify-between text-muted">
                    <dt>Service {servicePercent}%</dt>
                    <dd className="money">{formatIDR(totals.service)}</dd>
                  </div>
                ) : null}
                {totals.tax > 0 ? (
                  <div className="flex justify-between text-muted">
                    <dt>PPN</dt>
                    <dd className="money">{formatIDR(totals.tax)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="money">{formatIDR(totals.total)}</dd>
                </div>
              </dl>

              {error ? (
                <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                  {error}
                </p>
              ) : null}

              <button
                type="button"
                onClick={submit}
                disabled={pending || !lines.length}
                className="mt-4 h-12 w-full rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-strong disabled:bg-brand/50"
              >
                {pending ? "Mengirim…" : "Kirim pesanan"}
              </button>
              <p className="mt-2 pb-2 text-center text-[11px] text-muted">
                Bayar di kasir setelah makan.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function UtensilsGlyph() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M7 3v7a2 2 0 0 0 4 0V3" />
      <path d="M9 10v11" />
      <path d="M16 3c-1.5 1.5-2 3-2 5.5S15 13 16 13v8" />
      <path d="M16 3c1.5 1.5 2 3 2 5.5S17 13 16 13" />
    </svg>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
        active
          ? "bg-ink text-white shadow-[0_1px_2px_rgba(26,23,19,0.2)]"
          : "border border-line bg-surface text-ink hover:border-ink/25",
      )}
    >
      {children}
    </button>
  );
}
