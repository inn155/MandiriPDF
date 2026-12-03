# LocalPDF

**Your Files. Your Device. Your Privacy.**

LocalPDF adalah aplikasi web gratis dan open-source untuk memproses dokumen PDF langsung di browser perangkat pengguna tanpa mengunggah file ke server mana pun.

## Fitur Utama

1. **Compress PDF** — Mengompresi gambar tertanam (*Image XObject*) menggunakan `pdf-lib` dan `OffscreenCanvas` sambil menjaga teks tetap dapat diseleksi dan elemen vektor tetap tajam. Mendukung 5 preset kompresi, pengaturan lanjutan (kualitas, batas DPI, grayscale, hapus metadata), serta pencarian target ukuran otomatis.
2. **Merge PDF** — Menggabungkan beberapa dokumen PDF, mengatur urutan file, memilih halaman tertentu secara visual lewat thumbnail, serta menyesuaikan ukuran/orientasi halaman.
3. **Split PDF** — Memisahkan dokumen berdasarkan rentang halaman, interval tiap *N* halaman, ekstraksi halaman terpilih, pembagian dua bagian, atau titik potong kustom dengan ekspor satuan maupun arsip `.zip`.

## Arsitektur & Privasi

- **100% Client-Side:** Dibangun dengan Next.js Static Export (`output: 'export'`). Tidak menggunakan backend server, database, maupun analitik pihak ketiga.
- **Background Processing:** Seluruh pemrosesan berjalan di Web Worker terpisah (`workers/pdf.worker.ts`) dengan transfer memori *zero-copy*.
- **Offline Ready:** Menggunakan Service Worker (`out/sw.js`) yang melakukan *precaching* seluruh antarmuka dan worker lokal ke `CacheStorage`.

## Pengembangan Lokal

```bash
pnpm install
pnpm dev