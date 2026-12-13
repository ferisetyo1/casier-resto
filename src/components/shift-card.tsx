"use client";

import { useState } from "react";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { openShiftAction, closeShiftAction } from "@/app/actions/shift";
import { formatIDR } from "@/lib/pricing";

export function ShiftCard({
  open,
  cashSoFar,
}: {
  open: { id: string; openingCash: number; openedAt: string } | null;
  cashSoFar: number;
}) {
  const [closing, setClosing] = useState(false);

  if (!open) {
    return (
      <ActionForm action={openShiftAction} className="rounded-xl border border-line bg-surface p-4">
        <p className="text-sm font-medium">Shift belum dibuka</p>
        <p className="mt-1 text-xs text-muted">
          Isi modal awal kas supaya selisih akhir shift bisa dihitung.
        </p>
        <div className="mt-3 flex gap-2">
          <input
            name="openingCash"
            type="number"
            min={0}
            step={1000}
            defaultValue={200000}
            aria-label="Modal awal"
            className="h-11 w-36 rounded-lg border border-line px-3 text-sm"
          />
          <SubmitButton size="md">Buka shift</SubmitButton>
        </div>
      </ActionForm>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Shift terbuka</p>
          <p className="mt-0.5 text-xs text-muted">
            Modal {formatIDR(open.openingCash)} · kas masuk {formatIDR(cashSoFar)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setClosing((value) => !value)}
          className="rounded-lg border border-line px-3 py-2 text-xs font-medium hover:bg-paper"
        >
          {closing ? "Batal" : "Tutup shift"}
        </button>
      </div>
      {closing ? (
        <ActionForm action={closeShiftAction} className="mt-3">
          <label htmlFor="countedCash" className="text-xs font-medium text-muted">
            Uang fisik dihitung
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="countedCash"
              name="countedCash"
              type="number"
              min={0}
              step={1000}
              required
              className="h-11 w-36 rounded-lg border border-line px-3 text-sm"
            />
            <SubmitButton variant="secondary" size="md">
              Simpan tutup
            </SubmitButton>
          </div>
          <Link href="/admin/report" className="mt-2 inline-block text-xs text-brand hover:underline">
            Lihat rekap shift
          </Link>
        </ActionForm>
      ) : null}
    </div>
  );
}
