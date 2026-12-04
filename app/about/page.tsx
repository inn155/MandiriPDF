import Link from "next/link";
import { ArrowUpRight, Code2, ShieldCheck } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12">
      <section className="max-w-2xl space-y-3">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Tentang MandiriPDF
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          MandiriPDF membantu Anda mengolah PDF langsung di browser. Dokumen
          diproses di perangkat Anda.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-zinc-900">
              Open source, bisa dijalankan sendiri
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600">
              Kode sumber MandiriPDF tersedia di GitHub. Jika Anda ingin
              memeriksa cara kerjanya atau belum yakin menggunakannya secara
              online, unduh proyek dan jalankan langsung di perangkat Anda.
            </p>
            <a
              href="https://github.com/inn155/MandiriPDF"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Code2 className="h-4 w-4" />
              <span>Lihat kode sumber</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <p className="text-sm leading-relaxed text-zinc-600">
        Ingin tahu bagaimana dokumen ditangani? Baca{" "}
        <Link
          href="/privacy"
          className="font-medium text-zinc-900 underline underline-offset-4 transition-colors duration-200 hover:text-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          kebijakan privasi
        </Link>
        .
      </p>
    </div>
  );
}
