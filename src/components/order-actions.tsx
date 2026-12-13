"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { discountAction, mergeOrderAction, moveOrderAction, voidOrderAction } from "@/app/actions/orders";

export function DiscountForm({
  orderId,
  currentLabel,
}: {
  orderId: string;
  currentLabel: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="h-10 w-full rounded-lg border border-line text-sm font-medium hover:bg-paper"
      >
        {open ? "Tutup diskon" : "Diskon"}
      </button>
      {open ? (
        <ActionForm action={discountAction} className="mt-2 space-y-2 rounded-lg bg-paper p-3">
          <input type="hidden" name="orderId" value={orderId} />
          <p className="text-xs text-muted">{currentLabel}</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-medium text-muted">
              Tipe
              <select name="type" className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-2 text-sm">
                <option value="PERCENT">Persen (%)</option>
                <option value="AMOUNT">Rupiah</option>
                <option value="NONE">Hapus diskon</option>
              </select>
            </label>
            <label className="text-xs font-medium text-muted">
              Nilai
              <input
                name="value"
                type="number"
                min={0}
                step={1}
                className="money mt-1 h-10 w-full rounded-lg border border-line bg-surface px-2 text-sm"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted">
            Alasan
            <input
              name="reason"
              placeholder="Promo, komplain, staf makan…"
              className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-2 text-sm"
            />
          </label>
          <SubmitButton size="sm" block>
            Simpan diskon
          </SubmitButton>
          <p className="text-[11px] text-muted">Diskon di atas 30% butuh akun Pemilik.</p>
        </ActionForm>
      ) : null}
    </div>
  );
}

export function VoidForm({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="h-10 w-full rounded-lg border border-danger/30 text-sm font-medium text-danger hover:bg-danger-soft"
      >
        {open ? "Batal void" : "Void pesanan"}
      </button>
      {open ? (
        <ActionForm action={voidOrderAction} className="mt-2 space-y-2 rounded-lg bg-danger-soft p-3">
          <input type="hidden" name="orderId" value={orderId} />
          <label className="block text-xs font-medium text-danger">
            Alasan void (wajib)
            <input
              name="reason"
              required
              minLength={3}
              placeholder="Salah input, tamu batal…"
              className="mt-1 h-10 w-full rounded-lg border border-danger/30 bg-surface px-2 text-sm text-ink"
            />
          </label>
          <SubmitButton size="sm" variant="danger" block pendingLabel="Memproses…">
            Void sekarang
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}

export function MoveTableForm({
  orderId,
  currentTableId,
  tables,
}: {
  orderId: string;
  currentTableId: string | null;
  tables: { id: string; code: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="h-10 w-full rounded-lg border border-line text-sm font-medium hover:bg-paper"
      >
        {open ? "Tutup" : "Pindah meja"}
      </button>
      {open ? (
        <ActionForm action={moveOrderAction} className="mt-2 space-y-2 rounded-lg bg-paper p-3">
          <input type="hidden" name="orderId" value={orderId} />
          <label className="block text-xs font-medium text-muted">
            Meja tujuan
            <select
              name="tableId"
              defaultValue={currentTableId ?? ""}
              className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-2 text-sm"
            >
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  Meja {table.code}
                </option>
              ))}
            </select>
          </label>
          <SubmitButton size="sm" variant="secondary" block>
            Pindahkan
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}

export function MergeOrderForm({
  sourceId,
  candidates,
}: {
  sourceId: string;
  candidates: { id: string; code: string }[];
}) {
  const [open, setOpen] = useState(false);
  if (candidates.length === 0) return null;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="h-10 w-full rounded-lg border border-line text-sm font-medium hover:bg-paper"
      >
        {open ? "Tutup" : "Gabung pesanan"}
      </button>
      {open ? (
        <ActionForm action={mergeOrderAction} className="mt-2 space-y-2 rounded-lg bg-paper p-3">
          <input type="hidden" name="sourceId" value={sourceId} />
          <p className="text-[11px] text-muted">
            Item pesanan ini dipindah ke pesanan tujuan, lalu pesanan ini di-void.
          </p>
          <select
            name="targetId"
            className="h-10 w-full rounded-lg border border-line bg-surface px-2 text-sm"
            aria-label="Pesanan tujuan"
          >
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.code}
              </option>
            ))}
          </select>
          <SubmitButton size="sm" variant="secondary" block>
            Gabungkan
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
