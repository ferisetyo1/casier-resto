import type { Metadata } from "next";

export const metadata: Metadata = { title: "Meja tidak ditemukan" };

export default function GuestNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Kasir Resto</p>
      <h1 className="display text-2xl text-ink">Kode meja tidak dikenali</h1>
      <p className="text-sm text-muted">
        QR ini mungkin sudah diperbarui. Pindai ulang QR di meja, atau panggil pelayan untuk
        dibantu memesan.
      </p>
    </main>
  );
}
