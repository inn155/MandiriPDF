import Link from "next/link";
import { ArrowRight, FileLock2, HardDrive, WifiOff } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12">
      <section className="max-w-2xl space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <FileLock2 className="h-3.5 w-3.5" />
          <span>File diproses di perangkat Anda</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Privasi Anda
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          MandiriPDF memproses dokumen di browser. File PDF tidak diunggah ke
          server MandiriPDF.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <article className="space-y-3 rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2.5 text-zinc-900">
            <FileLock2 className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Pemrosesan dokumen</h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Dokumen dibuka dan diolah di browser Anda. Isi maupun nama file
            tidak dikirim ke server MandiriPDF.
          </p>
        </article>

        <article className="space-y-3 rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2.5 text-zinc-900">
            <HardDrive className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Penyimpanan file</h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            File berada di memori browser selama digunakan dan tidak disimpan
            oleh MandiriPDF. Tutup tab untuk mengakhiri sesi pemrosesan.
          </p>
        </article>

        <article className="space-y-3 rounded-xl border border-border bg-card p-6 shadow-sm md:col-span-2">
          <div className="flex items-center gap-2.5 text-zinc-900">
            <WifiOff className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Penggunaan offline</h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Setelah halaman dan aset aplikasi dimuat, alat dapat digunakan
            tanpa koneksi internet selama sesi tersebut tetap terbuka.
          </p>
        </article>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-zinc-900">
            Ingin memeriksa kodenya?
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600">
            MandiriPDF bersifat open source dan dapat dijalankan di perangkat
            Anda sendiri.
          </p>
        </div>
        <Link
          href="/about"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors duration-200 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span>Lihat kode sumber</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
