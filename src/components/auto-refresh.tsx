"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Polls the server component tree every 5s while the tab is visible. */
export function AutoRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  const seconds = Math.round(intervalMs / 1000);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
    };

    timer = setInterval(tick, intervalMs);
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [router, intervalMs]);

  return (
    <p role="status" className="sr-only">
      Layar ini memperbarui diri otomatis setiap {seconds} detik.
    </p>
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
