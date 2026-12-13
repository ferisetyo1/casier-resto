"use client";

import { useState } from "react";
import { cx } from "@/components/ui";

const OPTIONS = [
  { type: "CALL", label: "Panggil pelayan" },
  { type: "BILL", label: "Minta bill" },
] as const;

export function ServiceButtons({ qrToken }: { qrToken: string }) {
  const [pending, setPending] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function request(type: string, label: string) {
    setPending(type);
    setError(null);
    try {
      const response = await fetch(`/api/self-order/${qrToken}/requests`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Permintaan gagal dikirim");
      }
      setDone(label);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Permintaan gagal dikirim");
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map((option) => (
          <button
            key={option.type}
            type="button"
            onClick={() => request(option.type, option.label)}
            disabled={pending !== null}
            className={cx(
              "h-11 rounded-lg border text-sm font-medium transition-colors",
              done === option.label
                ? "border-ok/40 bg-ok-soft text-ok"
                : "border-line bg-surface text-ink hover:border-brand hover:text-brand",
              pending !== null && "opacity-60",
            )}
          >
            {pending === option.type ? "Mengirim…" : done === option.label ? "Terkirim" : option.label}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
      {done ? (
        <p role="status" className="mt-2 text-xs text-muted">
          Permintaan “{done}” dikirim. Staf melihatnya di layar kasir.
        </p>
      ) : null}
    </div>
  );
}
