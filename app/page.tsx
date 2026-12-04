import Link from "next/link";
import {
  Minimize2,
  Combine,
  Scissors,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";

const TOOLS = [
  {
    href: "/compress",
    title: "Kompres PDF",
    description: "Kecilkan ukuran PDF tanpa mengunggah file.",
    icon: Minimize2,
    badge: "Fitur Utama",
  },
  {
    href: "/merge",
    title: "Gabung PDF",
    description: "Gabungkan PDF, atur urutan, dan pilih halaman.",
    icon: Combine,
  },
  {
    href: "/split",
    title: "Pisah PDF",
    description: "Pisahkan PDF berdasarkan rentang atau halaman pilihan.",
    icon: Scissors,
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-16 py-2 sm:py-4">
      <section className="max-w-3xl space-y-5 py-4 sm:py-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Diproses di perangkat • Tanpa unggah • Open source</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          File Anda. Perangkat Anda. Privasi Anda.
        </h1>
        <p className="text-base leading-relaxed text-zinc-600">
          Kompres, gabungkan, atau pisahkan PDF langsung di browser. File Anda
          tidak diunggah ke server.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="group block min-w-0 rounded-xl focus-visible:outline-none"
            >
              <Card className="h-full justify-between border border-border p-6 shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-900 transition-colors group-hover:bg-zinc-900 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    {tool.badge && (
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                        {tool.badge}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-zinc-900">
                    {tool.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {tool.description}
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-1.5 text-sm font-medium text-zinc-900">
                  <span>Buka Tool</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Card>
            </Link>
          );
        })}
      </section>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-zinc-900">
              Ingin tahu cara privasi dijaga?
            </h3>
            <p className="mt-1 text-sm text-zinc-600">
              Lihat cara kerja pemrosesan lokal dan periksa koneksi sendiri.
            </p>
          </div>
          <Link
            href="/privacy"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Lihat Pusat Privasi
          </Link>
        </div>
      </section>
    </div>
  );
}
