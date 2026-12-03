import Link from "next/link";
import { Code2, ShieldCheck, Layers, ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <section className="max-w-2xl space-y-3">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          About LocalPDF
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          LocalPDF dibangun untuk menjawab kebutuhan sederhana: mengolah dokumen
          PDF (kontrak, KTP, transkrip nilai, laporan kerja) tanpa harus
          menyerahkan file tersebut ke server pihak ketiga.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <ShieldCheck className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-900">
            Fokus pada Tiga Fungsi Inti
          </h2>
          <p className="text-xs leading-relaxed text-zinc-600">
            Hanya menyediakan Compress, Merge, dan Split PDF agar antarmuka
            tetap ringan, cepat dimuat, dan mudah dipahami siapa saja.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <Layers className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-900">
            Arsitektur Statis Murni
          </h2>
          <p className="text-xs leading-relaxed text-zinc-600">
            Dikompilasi sebagai aplikasi statis (Next.js Static Export) tanpa
            database, tanpa backend API, dan tanpa sistem akun.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2">
          <Code2 className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-900">
            Open Source & Dapat Diaudit
          </h2>
          <p className="text-xs leading-relaxed text-zinc-600">
            Seluruh kode sumber tersedia secara publik sehingga siapa pun dapat
            memeriksa, memodifikasi, atau menghostingnya secara mandiri.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-semibold text-zinc-900">
          GitHub Repository
        </h2>
        <p className="text-xs leading-relaxed text-zinc-600">
          Kode sumber lengkap LocalPDF tersedia di GitHub. Anda dapat meninjau
          implementasi Web Worker, Service Worker, maupun melaporkan kendala
          penggunaan melalui repositori tersebut.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Code2 className="h-4 w-4" />
            <span>Buka GitHub Repository</span>
          </a>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <span>Baca Privacy Center</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}