# Design assets

Dua kelompok aset, keduanya berasal dari dokumen FigCraft yang diekspor ke `.fig` lalu diimpor ke Figma.

Figma (design of record): <https://www.figma.com/design/2DNU0uEjflUvRHbmd17IHH> — *Kasir Resto — Design*

| Berkas | Isi |
| --- | --- |
| `kasir-resto-design.figcraft` | Dokumen sumber FigCraft (pakai `figcraft.open_file` untuk mengedit) |
| `kasir-resto-flyer.fig` | Ekspor `.fig` yang diimpor ke Figma |
| `poster/kasir-resto-flyer.png` | Poster 1240×1860 (1×) |
| `poster/kasir-resto-flyer@2x.png` | Poster 2480×3720 (2×, untuk cetak) |
| `shots/*.png` | Tangkapan layar aplikasi produksi yang dipakai di poster |

## Poster

Headline: **Pesan dari meja. Tiket ke dapur. Struk otomatis.**
Isi: alur kasir → dapur → struk, lima keuntungan utama, CTA `casier-resto.vercel.app`, baris PIN demo.
Angka dan nama di poster berasal dari data demo (Warung Rasa, A1-001/A1-004/B2-005/TA-006).

Untuk memperbarui: edit frame `Poster · Kasir Resto v1.0` di FigCraft, ganti gambar di `shots/` bila tampilan berubah, ekspor ulang PNG + `.fig`, lalu impor `.fig` ke Figma.
