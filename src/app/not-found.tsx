import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Tidak ditemukan" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Kasir Resto</p>
      <h1 className="display text-2xl text-ink">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted">Tautan ini sudah tidak berlaku atau salah ketik.</p>
      <Link
        href="/"
        className="mt-2 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-medium text-white hover:bg-brand-strong"
      >
        Kembali ke beranda
      </Link>
    </main>
  );
}
