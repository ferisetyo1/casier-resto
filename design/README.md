# Design assets

Dua kelompok aset, keduanya berasal dari dokumen FigCraft.

Sumber desain: `kasir-resto-design.figcraft` di folder ini. Sejak v1.1.0 perubahan desain dikerjakan
langsung di FigCraft (`figcraft.open_file`), tanpa impor ulang ke Figma; ekspor `.fig` tetap dibuat
sebagai arsip. Snapshot Figma terakhir (arsip, tidak lagi diperbarui):
<https://www.figma.com/design/wvaBWYJTqWy8P8M7kgvqF4> — *Kasir Resto — Design*

| Berkas | Isi |
| --- | --- |
| `kasir-resto-design.figcraft` | Dokumen sumber FigCraft (pakai `figcraft.open_file` untuk mengedit) |
| `kasir-resto-flyer.fig` | Ekspor `.fig` yang diimpor ke Figma |
| `poster/kasir-resto-flyer.png` | Poster 1240×2180 (1×) |
| `poster/kasir-resto-flyer@2x.png` | Poster 2480×4360 (2×, untuk cetak) |
| `shots/*.png` | Tangkapan layar aplikasi produksi yang dipakai di poster |
| `shots/food-*.jpg` | Foto menu ilustrasi (Unsplash) untuk pita "Menu andalan" |

## Poster

Headline: **Pesan dari meja. Tiket ke dapur. Struk otomatis.**
Isi: alur kasir → dapur → struk, pita "Menu andalan" berisi 4 hidangan demo dengan harga asli
(`Nasi Goreng Kampung` 27.000, `Sate Ayam 10 Tusuk` 35.000, `Ayam Bakar Sambal Ijo` 38.000,
`Es Teh Manis` 8.000), lima keuntungan utama, CTA `casier-resto.vercel.app`, baris PIN demo.
Angka dan nama di poster berasal dari data demo (Warung Rasa, A1-001/A1-004/B2-005/TA-006).
Tipografi: judul dan heading pakai Playfair Display 700, teks isi dan label pakai Inter.
Tangkapan layar di poster (`pos.png`, `guest-status.png`) dan layar ponsel tamu (`guest-menu.png`)
diambil ulang setiap kali tema UI berubah.

Foto menu adalah ilustrasi stok, bukan foto pelanggan — diberi catatan `*foto menu ilustrasi` di footer.
Sumber (Unsplash License, atribusi tidak wajib):

- Nasi goreng — <https://unsplash.com/photos/1512058564366-18510be2db19>
- Sate ayam — <https://unsplash.com/photos/1696385793104-745d4dd65c5a>
- Ayam bakar — <https://unsplash.com/photos/1772693471187-6e7d364f99ee>
- Es teh — <https://unsplash.com/photos/1599767431130-41b1c51d9a7b>

## Memperbarui

1. Buka `design/kasir-resto-design.figcraft` di FigCraft (`figcraft.open_file`).
2. Ganti gambar di `shots/` bila tampilan aplikasi berubah, lalu `image.place` ulang.
3. `design.audit` (tanpa temuan high) dan `screenshot` untuk cek visual.
4. Ekspor PNG 1× + 2× poster plus `.fig` sebagai arsip, lalu `save_file` dokumen `.figcraft`.
5. Commit `design/` bersama perubahan kode yang menghasilkan tangkapan layar itu.

## Frame desain

| Frame | Isi |
| --- | --- |
| `Guest menu card · with photo` | kartu tamu 360 px, thumbnail 96 px di kiri, teks + tombol `Tambah` di kanan |
| `Guest menu card · no photo` | bentuk sama, thumbnail diganti placeholder |
| `Guest menu · desktop 2 kolom` | daftar 1040 px: dua kolom kartu 492 px, thumbnail 144 px |
| `Admin · photo slot` | slot unggah di `/admin/menu` |
| `Admin · Pengaturan · tarif pratinjau` | `/admin/settings` dua kolom: form + kartu pratinjau hitungan |
| `Rilis · /changelog` | halaman riwayat rilis: kartu per versi, badge `terbaru`, butir bahasa produk, baris `Detail teknis untuk tim` yang terlipat, contoh footer versi |
| `Guest status · …`, `Mock checkout · …`, `Receipt · payment line` | layar bayar online (belum dirilis) |
| `Poster · Kasir Resto v1.1` | poster 1240×2270 |
