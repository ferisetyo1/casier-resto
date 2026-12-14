# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan [Semantic Versioning](https://semver.org/lang/id/).

## [1.3.0] — 2026-12-14

Changelog dipisah dua: teks produk untuk klien di `CHANGELOG-PRODUCT.md`, log teknis tetap di berkas ini.

### Diubah

- **`/changelog`** menampilkan butir bahasa sehari-hari dari `CHANGELOG-PRODUCT.md`; bagian teknis dilipat di `<details>` "Detail teknis untuk tim", jadi klien tidak melihat istilah internal kecuali membukanya.
- **`src/lib/changelog.ts`**: `parseChangelog` tetap murni, ditambah `buildReleaseViews(technical, product)` yang menggabungkan dua berkas per versi. Rilis tanpa entri produk memakai ringkasan teknis sebagai cadangan.
- **`CURRENT_VERSION`** sekarang dari `CHANGELOG.md` (log teknis) — berkas yang selalu diperbarui lebih dulu.

### Ditambahkan

- **Uji jargon**: butir `CHANGELOG-PRODUCT.md` ditolak kalau memuat `blob`, `oidc`, `prisma`, `server action`, `endpoint`, `schema`, `migration`, `refactor`, atau `npm`.
- **Uji gabungan**: versi teratas wajib punya entri produk, dan section teknis tetap terbawa ke tampilan.

## [1.2.0] — 2026-12-14

Halaman riwayat rilis, dan versi aplikasi tampil di footer setiap halaman.

### Ditambahkan

- **`/changelog`**: daftar rilis dari `CHANGELOG.md` (versi, tanggal, ringkasan, bagian, butir), rilis terbaru ditandai `terbaru`. Halaman diprerender saat build — berkas markdown dibaca sekali di module scope, tidak ada akses berkas saat request.
- **Footer versi**: `Kasir Resto v1.2.0` + tautan `Riwayat rilis` di setiap halaman staf, menu tamu QR, dan layar masuk. Footer menempel di dasar viewport saat isi halaman pendek.
- **`src/lib/changelog.ts`**: parser subset Keep a Changelog (judul rilis, bagian `###`, butir, lanjutan baris menjorok). `CURRENT_VERSION` diambil dari rilis teratas, jadi satu sumber kebenaran.
- **Uji** `src/lib/changelog.test.ts`: bentuk keluaran parser, isi `CHANGELOG.md` asli, dan kesamaan `CURRENT_VERSION` dengan `package.json`.

### Catatan

- Tidak ada dependency baru: markdown tidak dirender sebagai HTML mentah, hanya butir dan `code` sebaris.
- Versi di footer berasal dari `CHANGELOG.md`, bukan `package.json`; uji memastikan keduanya sama supaya tidak pernah berbeda lagi.

## [1.1.0] — 2026-12-14

Foto menu: satu foto per item yang diunggah Pemilik, tampil di menu tamu QR dan pemilih menu kasir.

### Ditambahkan

- **Foto menu** (`/admin/menu` → tiap menu): unggah/ganti/hapus satu foto, maksimal 4 MB, JPG/PNG/WebP. Tipe berkas diperiksa dari magic bytes, bukan nama file atau MIME yang dikirim browser.
- **Penyimpanan**: Vercel Blob publik (`casier-resto-menu`, region `sin1`) lewat OIDC; foto lama dihapus setelah foto baru tersimpan.
- **Tamu**: kartu menu QR jadi baris ringkas — thumbnail foto di kiri (96 px di ponsel, 144 px di layar lebar), nama, deskripsi, harga, tombol `Tambah`. Di ≥ 1024 px daftar jadi dua kolom, jadi sembilan menu muat tanpa scroll panjang.
- **Kasir**: pemilih "Tambah item" menampilkan thumbnail 40 px di samping nama menu.
- **Jejak audit**: `menu.item.photo` dan `menu.item.photo.remove`.
- **Tampilan**: judul halaman pakai Fraunces (serif), kartu `rounded-2xl` dengan satu bayangan lembut, nav berbentuk pill, warna kertas hangat `#f7f4ee`. `/admin/settings` jadi dua kolom dengan kartu **Pratinjau hitungan** (contoh Rp 100.000 → subtotal, service, PPN, total). `/admin/menu` menampilkan chip **Kategori aktif** di bawah form kategori.

### Catatan

- Server Action dinaikkan ke `bodySizeLimit: "5mb"` karena batas bawaan 1 MB lebih kecil dari batas foto 4 MB.
- `<img>` biasa + kotak rasio tetap (bukan `next/image`): foto gagal muat tidak menggeser layout. Naikkan ke `next/image` kalau bandwidth jadi masalah.
- Belum ada crop, beberapa foto per item, atau transformasi CDN.
- Pembayaran online tamu (QRIS/VA mock) belum masuk rilis ini.

## [1.0.0] — 2026-12-14

Rilis pertama: POS restoran lengkap untuk satu outlet, dipakai dari browser di kasir, dapur, dan ponsel tamu.

### Ditambahkan

- **Kasir**: pesanan dine-in / takeaway / delivery, pilih meja, cari menu, opsi menu (satu opsi per baris), catatan per item, kirim ke dapur, tambah item ke pesanan yang sedang dimasak.
- **Pembayaran**: tunai/QRIS, penuh atau sebagian, kembalian otomatis, tombol nominal cepat, struk 80mm.
- **Diskon**: persen atau rupiah dengan alasan wajib; di atas 30% hanya Pemilik yang bisa menyimpan.
- **Meja**: peta meja berisi pesanan aktif, buka meja, pindah meja, gabung pesanan, void beralasan.
- **Dapur**: antrean per stasiun (Dapur/Bar), tandai item siap, tiket dapur 80mm, refresh otomatis 4 detik.
- **Tamu lewat QR meja**: menu per kategori, keranjang dengan catatan per item, kirim langsung ke dapur, layar status yang memperbarui diri, panggil pelayan / minta bill.
- **Shift**: buka dengan modal awal, tutup dengan uang fisik dihitung, selisih dan rekap per shift.
- **Konsol pemilik**: menu & harga (kategori, item, opsi, stasiun, tandai habis), meja & QR (unduh QR), staf & PIN, pengaturan service/PPN, laporan harian, audit log.
- **Keamanan**: login PIN staf (scrypt) + JWT HS256 HttpOnly 12 jam, peran OWNER/CASHIER/KITCHEN dicek di setiap halaman dan server action, token QR dibatasi ke mejanya.
- **Operasional**: nomor pesanan harian atomik (`A1-001`), semua waktu ditampilkan dalam `Asia/Jakarta`, peringatan data usang bila polling gagal.

### Diperbaiki sebelum rilis

- Pembayaran tidak bisa disimpan karena batas langkah input nominal (ditemukan saat uji produksi).
- Rekonsiliasi kas shift menghitung kembalian dua kali sehingga uang fisik selalu dilaporkan lebih kecil.
- Pesanan tamu dari QR tertahan sebagai draft dan tidak pernah sampai ke dapur.
- Pesanan yang sudah disajikan tetapi belum dibayar hilang dari papan kasir.
- Pesanan berselisih nol setelah diskon 100% tidak bisa ditutup.
- Retry nomor pesanan berjalan di dalam transaksi yang sudah gagal, sehingga kode ganda tidak benar-benar diulang.
- Dua kasir bisa membayar pesanan yang sama secara bersamaan; baris pesanan kini dikunci saat pembayaran.
- Halaman **Staf & PIN** gagal dimuat (fungsi label peran dipanggil dari modul client).
- Tombol "Tambah item" disembunyikan untuk pesanan yang sedang dimasak, padahal spesifikasi mengizinkannya.
- Keranjang tamu tidak menampilkan service charge, sehingga total tamu berbeda dari kasir.

### Catatan

- Belum ada refund setelah lunas; koreksi dilakukan dengan void sebelum pembayaran.
- Cetak memakai dialog print browser ke printer 80mm (driver OS).
- Satu outlet per instalasi; multi-cabang belum didukung.
