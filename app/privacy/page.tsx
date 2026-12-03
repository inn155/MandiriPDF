import Link from "next/link";
import {
  ShieldCheck,
  ServerOff,
  HardDrive,
  WifiOff,
  Terminal,
  Cpu,
  ExternalLink,
} from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="space-y-8">
      <section className="max-w-2xl space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Arsitektur Zero-Upload & Local-First</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Privacy Center
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          Privasi di LocalPDF bukan sekadar kebijakan tertulis, melainkan hasil
          dari desain arsitektur statis yang tidak memiliki backend server untuk
          menerima file.
        </p>
      </section>

      {/* 4 Pilar Utama */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2.5 text-zinc-900 font-semibold text-sm">
            <Cpu className="h-4 w-4 text-zinc-700" />
            <span>Bagaimana LocalPDF Memproses Dokumen?</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600">
            Saat Anda memilih file PDF, browser membaca data biner file ke
            dalam memori lokal (RAM) menggunakan File API. Seluruh manipulasi
            halaman dan optimasi gambar dijalankan di utas terpisah (Web
            Worker) memakai <strong>pdf-lib</strong>,{" "}
            <strong>PDF.js</strong>, dan <strong>OffscreenCanvas</strong>.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2.5 text-zinc-900 font-semibold text-sm">
            <ServerOff className="h-4 w-4 text-zinc-700" />
            <span>Apakah Dokumen Dikirim ke Server?</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600">
            <strong>Tidak pernah.</strong> LocalPDF di-deploy sebagai aplikasi
            statis murni (Static Export). Tidak ada API endpoint, database,
            cloud storage, maupun layanan analitik pihak ketiga yang menerima
            atau mencatat isi maupun nama file Anda.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2.5 text-zinc-900 font-semibold text-sm">
            <HardDrive className="h-4 w-4 text-zinc-700" />
            <span>Apakah Dokumen Disimpan di Browser?</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600">
            <strong>Tidak.</strong> Dokumen PDF Anda hanya berada sementara di
            memori kerja (RAM) selama tab terbuka dan otomatis dilepas saat
            Anda mengganti file, menutup tab, atau menyegarkan halaman.
            CacheStorage hanya menyimpan kode aplikasi dan engine PDF.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2.5 text-zinc-900 font-semibold text-sm">
            <WifiOff className="h-4 w-4 text-zinc-700" />
            <span>Bagaimana Offline Mode Bekerja?</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600">
            Saat pertama kali dibuka, Service Worker mengunduh dan menyimpan
            seluruh antarmuka serta engine worker lokal ke dalam{" "}
            <code>CacheStorage</code> browser. Setelah status{" "}
            <strong>Offline Ready</strong> muncul, Anda dapat memutus koneksi
            internet sepenuhnya dan tetap menggunakan semua tools.
          </p>
        </div>
      </section>

      {/* Panduan Verifikasi Mandiri lewat Browser DevTools */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-5 w-5 text-zinc-900" />
          <h2 className="text-base font-semibold text-zinc-900">
            Cara Memverifikasi Aktivitas Jaringan Secara Mandiri
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-zinc-600">
          Anda tidak perlu memercayai klaim kami begitu saja. Ikuti langkah
          berikut menggunakan alat bawaan browser (Chrome, Firefox, Edge, atau
          Brave) untuk membuktikan tidak ada data yang keluar dari perangkat:
        </p>

        <ol className="list-decimal space-y-2.5 pl-5 text-xs leading-relaxed text-zinc-700">
          <li>
            Buka salah satu halaman tool (misalnya{" "}
            <Link href="/compress" className="font-medium underline">
              Compress PDF
            </Link>
            ), lalu klik tombol <strong>Saya Mengerti, Lanjutkan</strong>.
          </li>
          <li>
            Tekan <kbd className="rounded border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">F12</kbd>{" "}
            atau{" "}
            <kbd className="rounded border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">Ctrl + Shift + I</kbd>{" "}
            (Mac:{" "}
            <kbd className="rounded border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">Cmd + Option + I</kbd>
            ) untuk membuka <strong>Developer Tools</strong>.
          </li>
          <li>
            Pilih tab <strong>Network</strong>, lalu klik ikon{" "}
            <strong>Clear network log</strong> (ikon lingkaran dicoret) untuk
            mengosongkan catatan sebelumnya.
          </li>
          <li>
            <em>(Opsional — Isolasi Maksimal)</em> Ubah dropdown{" "}
            <strong>No throttling</strong> di bagian atas tab Network menjadi{" "}
            <strong>Offline</strong>, atau matikan Wi-Fi perangkat Anda.
          </li>
          <li>
            Pilih file PDF sensitif Anda, jalankan proses Compress/Merge/Split,
            dan unduh hasilnya. Perhatikan daftar di tab <strong>Network</strong>
            : tidak akan muncul satu pun permintaan <code>POST</code> atau{" "}
            <code>PUT</code> yang mengirimkan data keluar.
          </li>
        </ol>
      </section>

      {/* Dependency & Transparansi Teknis */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900">
          Teknologi & Keterbatasan Teknis
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2 pr-4 font-medium">Komponen</th>
                <th className="py-2 pr-4 font-medium">Teknologi</th>
                <th className="py-2 font-medium">Peran & Lokasi Eksekusi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-700">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-zinc-900">
                  Manipulasi Struktur PDF
                </td>
                <td className="py-2.5 pr-4 font-mono">pdf-lib</td>
                <td className="py-2.5">
                  Split, Merge, penghapusan metadata, dan penggantian stream
                  gambar di Web Worker lokal.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-zinc-900">
                  Rendering Preview
                </td>
                <td className="py-2.5 pr-4 font-mono">PDF.js (pdfjs-dist)</td>
                <td className="py-2.5">
                  Merender thumbnail halaman secara lokal menggunakan worker
                  mandiri tanpa CDN eksternal.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-zinc-900">
                  Optimasi Gambar
                </td>
                <td className="py-2.5 pr-4 font-mono">OffscreenCanvas API</td>
                <td className="py-2.5">
                  Kompresi ulang dan downsampling gambar tertanam langsung oleh
                  mesin grafis browser.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-zinc-900">
                  Pengarsipan ZIP
                </td>
                <td className="py-2.5 pr-4 font-mono">JSZip</td>
                <td className="py-2.5">
                  Membungkus banyak file hasil Split PDF ke dalam satu arsip
                  .zip di memori perangkat.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="pt-2">
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-900 underline hover:text-zinc-700"
          >
            <span>Lihat informasi proyek & repositori kode sumber</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}