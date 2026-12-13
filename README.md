# Kasir Resto Pintar

POS restoran untuk warung dan restoran kecil: pesanan kasir, tiket dapur, struk 80mm, pesan mandiri dari QR meja, dan konsol pemilik. Bahasa Indonesia, Rupiah, zona waktu `Asia/Jakarta`.

- Produksi: <https://casier-resto.vercel.app>
- Repo: <https://github.com/ferisetyo1/casier-resto>

## Coba cepat (data demo)

Login staf memakai PIN:

| Peran | Nama | PIN | Akses |
| --- | --- | --- | --- |
| Pemilik | Pemilik | `1111` | semua, termasuk Kelola (menu, meja, staf, laporan, audit) |
| Kasir | Kasir Satu | `2222` | kasir, meja, dapur, tutup shift |
| Dapur | Dapur Satu | `3333` | antrean dapur saja |

Meja demo: A1, A2, B1, B2 — masing-masing punya QR sendiri di `/admin/tables` (tombol buka tamu). Buka tautan QR untuk mencoba alur pesan mandiri: tamu memilih menu, menambah catatan per item, mengirim, lalu memantau status di layar tamu.

Contoh alur 2 menit: login `2222` → buka shift (modal 200.000) → **+ Pesanan baru** → pilih meja → ketuk menu → **Buat pesanan** → **Kirim ke dapur** → tiket dapur tercetak → login `3333` → tandai item **Siap** → kembali sebagai kasir → bayar (tunai/QRIS, boleh sebagian) → struk.

## Fitur

**Kasir**
- Tipe pesanan dine-in / takeaway / delivery, meja, nama & telepon pelanggan, alamat kirim.
- Cari menu, opsi menu (satu opsi per baris), catatan per item.
- Kirim ke dapur, tambah item ke pesanan yang sedang dimasak (putaran baru).
- Diskon persen atau rupiah dengan alasan; di atas 30% hanya Pemilik.
- Pembayaran tunai/QRIS, sebagian atau penuh, kembalian otomatis.
- Pindah meja, gabung pesanan, void dengan alasan wajib.
- Struk 80mm dan tiket dapur siap cetak (print browser).
- Shift: buka dengan modal awal, tutup dengan uang fisik dihitung, selisih dilaporkan.

**Dapur**
- Antrean per stasiun (Dapur/Bar), tandai item siap, cetak tiket, refresh otomatis.

**Tamu (QR meja)**
- Menu per kategori, keranjang, catatan per item, kirim pesanan langsung ke dapur.
- Layar status pesanan yang memperbarui diri.
- Panggil pelayan / minta bill.

**Pemilik**
- Menu & harga: kategori, item, opsi, stasiun, tandai habis.
- Meja & QR: tambah meja, unduh QR, buka tampilan tamu.
- Staf & PIN: tambah staf, ubah peran, ganti PIN, nonaktifkan.
- Pengaturan: nama resto, alamat, telepon, service %, PPN %.
- Laporan harian: omzet, jumlah pesanan, diskon, service, PPN, metode bayar.
- Audit: jejak semua aksi sensitif.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 + Prisma Postgres · `jose` (JWT HttpOnly) · `qrcode`.

## Menjalankan lokal

```bash
npm install
# .env.local: DATABASE_URL, DATABASE_URL_POOLED, AUTH_SECRET
npx prisma db push
npm run db:seed
npm run dev
```

`AUTH_SECRET` minimal 32 karakter acak. Seed membuat 3 staf, 4 meja, 9 menu, dan pengaturan contoh.

## Perintah

- `npm run dev` — server lokal
- `npm run build` — build produksi (Turbopack)
- `npm run typecheck` — `tsc --noEmit`
- `npm run test` — test unit (`node --test`)
- `npm run lint` — ESLint
- `npm run db:push` / `npm run db:seed` — skema + data demo
- `npm run db:check` — uji alur pesanan end-to-end ke database (`prisma/flow-check.ts`)

## Struktur

```
src/app/(staff)      layar staf: pos, meja, dapur, admin
src/app/[qrToken]    tampilan tamu + status pesanan
src/app/print        struk 80mm & tiket dapur
src/app/api          QR, pesan mandiri, cek koneksi
src/lib              order/pricing/shift/staff/audit + aturan status
prisma               skema, seed, flow-check
.scratch/pos-core    artefak lifecycle (discovery → spec → desain → arsitektur → tiket)
docs/quality-audit   audit mutu, UI, aksesibilitas, kode
```

## Keamanan & batasan

- Sesi staf: PIN di-hash scrypt, JWT HS256 di cookie HttpOnly 12 jam, peran dicek di setiap halaman dan server action.
- Token QR hanya memberi akses ke meja tersebut; endpoint tamu tidak bisa membaca pesanan meja lain.
- Tampilan memperbarui diri dengan polling 5 detik (dapur 4 detik); bila koneksi putus muncul peringatan data mungkin usang.
- Belum ada: refund setelah lunas, cetak ke printer jaringan (memakai dialog print browser), multi-cabang, dan pembayaran online.

## Dokumen

- Spesifikasi: `.scratch/pos-core/spec.md`, `spec-addendum-v1.1.md`
- Desain: `.scratch/pos-core/design.md`
- Arsitektur + ADR: `.scratch/pos-core/architecture.md`, `architecture-v1.1.md`, `docs/adr/`
- Audit: `docs/quality-audit/2026-12-14-*.md`
- Riwayat rilis: `CHANGELOG.md`, `docs/release-notes/v1.0.0.md`
