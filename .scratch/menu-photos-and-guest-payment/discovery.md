# Discovery: menu-photos-and-guest-payment

**Status:** brainstormed 2026-12-14

## Problem

Dua kesenjangan dari v1.0.0, keduanya terlihat oleh tamu:

1. **Menu tanpa foto.** Tamu yang memesan dari QR hanya melihat nama dan harga. Untuk menu yang tidak familier (Sate Ayam 10 Tusuk, Gado-gado, Kopi Susu Gula Aren) tamu ragu, bertanya ke pelayan, atau tidak memesan. Warung yang sudah punya foto di Instagram atau poster tidak bisa menampilkannya di POS.
2. **Tamu tidak bisa membayar dari meja.** Self-order berhenti di "bayar di kasir". Tamu harus melambai, menunggu kasir datang atau berjalan ke kasir, dan kasir harus mencari pesanan meja itu. Untuk takeaway/delivery yang dipesan dari meja, ini menambah antrean di kasir dan membuat meja tidak bisa cepat diputar.

## Users

| Actor | Today | What they need |
| --- | --- | --- |
| Tamu (self-order) | Memindai QR, memesan, lalu menunggu kasir menagih | Lihat foto sebelum memutuskan; selesaikan pembayaran dari ponsel tanpa memanggil siapa pun |
| Kasir | Menagih semua meja secara manual; menghitung uang tunai/QRIS di mesin EDC terpisah | Tidak lagi menagih meja yang sudah bayar online; rekonsiliasi shift tidak tercampur pembayaran online |
| Pemilik | Menempelkan foto menu di poster/dinding; menu digital tanpa gambar | Mengunggah foto sendiri per item, langsung tampil di layar tamu dan kasir |
| Dapur | Menerima tiket tanpa status pembayaran | Tetap tidak peduli pembayaran; hanya perlu pesanan tidak berubah di tengah masak |

## Solution direction

**Foto menu.** Satu foto per item, diunggah Pemilik dari perangkat di **Kelola → Menu & harga** (JPG/PNG/WebP, maks 4 MB), disimpan di Vercel Blob dan dirujuk dari `MenuItem.imageUrl`. Foto tampil sebagai thumbnail di kartu menu kasir, di daftar menu tamu (rasio tetap, `object-cover`), dan di halaman detail pesanan. Item tanpa foto tetap tampil rapi (placeholder netral, bukan kotak rusak).

**Pembayaran tamu.** Halaman status tamu mendapat tombol **Bayar online** (QRIS atau Virtual Account) yang membuat *payment intent* di server, menampilkan halaman bayar mock yang meniru hosted checkout: QR/nomor VA, countdown, dan tombol **Simulasikan pembayaran berhasil**. Gateway adalah modul `src/lib/payments/` dengan antarmuka sempit (`createIntent`, `getIntent`, `settleIntent`) sehingga implementasi Midtrans/Xendit nanti hanya mengganti satu file, bukan alur. Setelah intent lunas, pesanan menjadi `PAID` dan layar tamu menampilkan **Lunas**; layar kasir dan struk menandai metode `ONLINE`. Bayar di kasir tetap berjalan seperti sekarang (opsional), termasuk untuk pesanan yang intent-nya dibatalkan/kedaluwarsa.

## Alternatives considered

| Option | Why rejected |
| ------ | ------------ |
| Foto sebagai data base64 di kolom Postgres | Membengkakkan baris, memperlambat query papan kasir, dan memakan kuota database; tidak ada cache/CDN untuk gambar |
| Foto hanya berupa kolom URL yang ditempel | Tidak ada jaminan ukuran/rasio; pemilik warung umumnya tidak punya URL siap pakai; tetap butuh upload cepat |
| Galeri beberapa foto per item | Kebutuhan belum terbukti untuk satu outlet; menambah tabel, urutan, dan UI admin yang besar |
| Gateway sungguhan (Midtrans/Xendit) sekarang | Butuh akun merchant, verifikasi bisnis, dan biaya per transaksi; belum ada entitas usaha yang bisa mendaftar, dan kredensial tidak tersedia |
| Pembayaran online tanpa gateway (tandai lunas sendiri oleh tamu) | Tidak realistis: tamu bisa menandai lunas tanpa membayar, dan tidak ada jejak transaksi yang bisa direkonsiliasi |
| Link bayar untuk takeaway/delivery juga | Butuh permukaan baru (link publik per pesanan, kontrol akses, kedaluwarsa); di luar kebutuhan meja yang sekarang |
| Self-order wajib bayar online | Tamu tanpa e-wallet/VA tidak bisa memesan; menaikkan gesekan di jam sibuk |

## Success measures

- Pemilik bisa mengunggah foto untuk minimal 9 item seed dalam < 2 menit, tanpa error dan tanpa menyentuh database.
- Tampilan tamu dan kartu menu kasir memuat foto tanpa layout shift; item tanpa foto tidak merusak grid.
- Tamu bisa menyelesaikan mock payment dari status pesanan dalam < 5 langkah, dan pesanan berubah `PAID` tanpa aksi kasir.
- Kasir tidak bisa menagih ulang pesanan yang sudah `PAID`; tombol bayar hilang dan struk menampilkan metode `Online`.
- Rekonsiliasi shift tidak berubah: pembayaran `ONLINE` tidak menambah "kas masuk" maupun uang fisik yang dihitung.
- Intent yang kedaluwarsa/dibatalkan tidak menghasilkan pesanan `PAID`, dan tamu bisa kembali ke opsi bayar di kasir.

## Open questions

Untuk `/to-spec`:

- Batas ukuran & tipe file final (usul: 4 MB, JPG/PNG/WebP) dan apa yang terjadi pada blob lama saat foto diganti/dihapus.
- Apakah kasir boleh mengganti foto (peran apa yang boleh upload) — usul: hanya PEMILIK.
- Perilaku saat intent kedaluwarsa: bisa membuat intent baru berkali-kali? Berapa masa berlaku (usul: 15 menit)?
- Apakah pembayaran online boleh terjadi saat shift kasir tertutup (usul: ya, karena tidak menyentuh kas fisik).
- Apa yang tampil di struk untuk pembayaran online (usul: "Online (QRIS)" / "Online (VA)").

Untuk `/architecture`:

- Bentuk model `PaymentIntent` (id, orderId, method, amount, status, expiresAt, provider, providerRef) dan transisi statusnya.
- Bagaimana mock gateway memberi sinyal "lunas" secara aman (endpoint server-to-server disimulasikan, bukan tombol tamu langsung mengubah status).
- Idempotensi & race: dua tab tamu, kasir membayar saat intent berjalan.
- Batas konkurensi upload: satu upload per item, hapus blob lama setelah sukses.

## Domain notes

Istilah baru untuk `GLOSSARY.md` di stage spec:

- **Payment intent** — niat bayar online untuk satu pesanan, punya status sendiri (`pending`, `paid`, `expired`, `cancelled`) dan tidak sama dengan `Payment` (baris uang yang benar-benar diterima).
- **Mock gateway** — implementasi gateway pembayaran tiruan di dalam aplikasi, dengan antarmuka yang sama seperti gateway sungguhan.
- **Virtual Account (VA)** — nomor rekening bayar sekali pakai yang ditampilkan gateway; di mock hanya nomor yang bisa "dibayar".
- **Bayar online** — pembayaran dari ponsel tamu, bukan dari layar kasir. Metode pesanan menjadi `ONLINE`, tidak dihitung sebagai kas fisik.
