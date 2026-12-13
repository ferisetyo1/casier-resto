"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Polls the server component tree every 5s while the tab is visible.
 * A failed poll is surfaced: staff must never read a stale board as live.
 */
export function AutoRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  const seconds = Math.round(intervalMs / 1000);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let failures = 0;

    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/ping", { cache: "no-store" });
        if (!res.ok) throw new Error(`ping ${res.status}`);
        failures = 0;
        if (!cancelled) setStale(false);
        router.refresh();
      } catch {
        failures += 1;
        if (!cancelled) setStale(true);
      }
    };

    const schedule = () => {
      const delay = failures === 0 ? intervalMs : Math.min(intervalMs * 2 ** failures, 30000);
      timer = setTimeout(async () => {
        await tick();
        if (!cancelled) schedule();
      }, delay);
    };

    schedule();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [router, intervalMs]);

  return (
    <>
      <p role="status" className="sr-only">
        Layar ini memperbarui diri otomatis setiap {seconds} detik.
      </p>
      {stale ? (
        <p
          role="alert"
          className="no-print rounded-lg border border-warn/40 bg-warn-soft px-3 py-2 text-xs font-medium text-warn"
        >
          Koneksi terputus — tampilan mungkin sudah usang. Mencoba menyambung ulang…
        </p>
      ) : null}
    </>
  );
}

export function PrintButton({ label = "Cetak" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={async () => {
        if ("fonts" in document) await document.fonts.ready;
        window.print();
      }}
      className="no-print inline-flex h-11 items-center justify-center rounded-lg bg-brand px-5 text-sm font-medium text-white hover:bg-brand-strong"
    >
      {label}
    </button>
  );
}
