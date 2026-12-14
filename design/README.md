# Design assets

Dua kelompok aset, keduanya berasal dari dokumen FigCraft yang diekspor ke `.fig` lalu diimpor ke Figma.

Figma (design of record): <https://www.figma.com/design/J59VbobU6YuZSJy0qYEHGt> — *Kasir Resto — Design*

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

Foto menu adalah ilustrasi stok, bukan foto pelanggan — diberi catatan `*foto menu ilustrasi` di footer.
Sumber (Unsplash License, atribusi tidak wajib):

- Nasi goreng — <https://unsplash.com/photos/1512058564366-18510be2db19>
- Sate ayam — <https://unsplash.com/photos/1696385793104-745d4dd65c5a>
- Ayam bakar — <https://unsplash.com/photos/1772693471187-6e7d364f99ee>
- Es teh — <https://unsplash.com/photos/1599767431130-41b1c51d9a7b>

## Memperbarui

1. Edit frame `Poster · Kasir Resto v1.0` di FigCraft (`figcraft.open_file` → `design/kasir-resto-design.figcraft`).
2. Ganti gambar di `shots/` bila tampilan aplikasi berubah, lalu `image.place` ulang.
3. `design.audit` (harus 0 high/medium) dan `screenshot` untuk cek visual.
4. Ekspor PNG 1× + 2× dan `.fig`, lalu impor `.fig` ke Figma.

Catatan Figma: akun Free hanya boleh 3 file, jadi impor ulang berarti **pindahkan file lama ke Trash
lebih dulu**, impor `.fig` baru, lalu ganti nama menjadi *Kasir Resto — Design*. URL file berubah
setiap impor — perbarui tautan di `design/README.md` dan `.scratch/menu-photos-and-guest-payment/design.md`.
