"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { paymentAction } from "@/app/actions/orders";
import { computeChange, formatIDR } from "@/lib/pricing";
import { cx } from "@/components/ui";

export function PayForm({
  orderId,
  total,
  paid,
  remaining,
}: {
  orderId: string;
  total: number;
  paid: number;
  remaining: number;
}) {
  const [method, setMethod] = useState<"CASH" | "QRIS">("CASH");
  const [amount, setAmount] = useState<number>(remaining);
  const change = method === "CASH" ? computeChange(remaining, amount) : 0;
  const settles = amount >= remaining;
  const quick = [remaining, 50000, 100000, 200000, 500000]
    .filter((value) => value >= remaining)
    .filter((value, index, list) => list.indexOf(value) === index)
    .slice(0, 4);

  if (remaining <= 0) {
    return (
      <ActionForm action={paymentAction} className="space-y-3">
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="method" value="CASH" />
        <input type="hidden" name="amount" value="0" />
        <p className="text-sm text-muted">
          Tagihan nol setelah diskon. Pesanan ditutup tanpa mengambil uang.
        </p>
        <SubmitButton block size="lg" pendingLabel="Memproses…">
          Tutup pesanan
        </SubmitButton>
      </ActionForm>
    );
  }

  return (
    <ActionForm action={paymentAction} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="method" value={method} />

      <div className="grid grid-cols-2 gap-2">
        {(["CASH", "QRIS"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setMethod(option)}
            aria-pressed={method === option}
            className={cx(
              "h-12 rounded-lg border text-sm font-medium",
              method === option
                ? "border-brand bg-brand-soft text-brand-strong"
                : "border-line bg-surface hover:bg-paper",
            )}
          >
            {option === "CASH" ? "Tunai" : "QRIS"}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="amount" className="text-sm font-medium">
          Nominal diterima
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          min={1}
          step={1}
          value={amount}
          onChange={(event) => setAmount(Number(event.target.value))}
          required
          className="money mt-1 h-12 w-full rounded-lg border border-line bg-surface px-3 text-lg"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {quick.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setAmount(value)}
              className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-brand hover:text-brand"
            >
              {formatIDR(value)}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">
          Tambahkan nol? Pembayaran sebagian diperbolehkan; pesanan tetap terbuka sampai lunas.
        </p>
      </div>

      <dl className="space-y-1 rounded-lg bg-paper px-3 py-2 text-sm">
        <div className="flex justify-between text-muted">
          <dt>Total</dt>
          <dd className="money">{formatIDR(total)}</dd>
        </div>
        <div className="flex justify-between text-muted">
          <dt>Sudah dibayar</dt>
          <dd className="money">{formatIDR(paid)}</dd>
        </div>
        <div className="flex justify-between font-semibold">
          <dt>Sisa</dt>
          <dd className="money">{formatIDR(remaining)}</dd>
        </div>
        {method === "CASH" && change > 0 ? (
          <div className="flex justify-between text-ok">
            <dt>Kembalian</dt>
            <dd className="money">{formatIDR(change)}</dd>
          </div>
        ) : null}
      </dl>

      <SubmitButton block size="lg" pendingLabel="Memproses…">
        {settles ? "Bayar & tutup pesanan" : `Bayar sebagian (${formatIDR(Math.min(amount, remaining))})`}
      </SubmitButton>
    </ActionForm>
  );
}
