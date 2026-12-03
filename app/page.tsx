import Link from "next/link";
import {
  Minimize2,
  Combine,
  Scissors,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

const TOOLS = [
  {
    href: "/compress",
    title: "Compress PDF",
    description:
      "Perkecil ukuran file PDF dengan preset kualitas atau target ukuran tertentu tanpa mengunggah dokumen.",
    icon: Minimize2,
    badge: "Fitur Utama",
  },
  {
    href: "/merge",
    title: "Merge PDF",
    description:
      "Gabungkan beberapa file PDF, atur urutan halaman, dan pilih rentang halaman tertentu secara visual.",
    icon: Combine,
  },
  {
    href: "/split",
    title: "Split PDF",
    description:
      "Pisahkan satu PDF menjadi beberapa bagian berdasarkan rentang, interval halaman, atau ekstrak halaman pilihan.",
    icon: Scissors,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-12 py-4">
      <section className="max-w-2xl space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>100% Client-Side • Zero Server Upload • Open Source</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Your Files. Your Device. Your Privacy.
        </h1>
        <p className="text-base leading-relaxed text-zinc-600">
          LocalPDF memproses dokumen PDF langsung menggunakan memori dan
          browser perangkat Anda. Tidak ada akun, tidak ada pelacakan, dan file
          Anda tidak pernah dikirim ke server mana pun.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 transition-all hover:border-zinc-400 hover:shadow-xs"
            >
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
            </Link>
          );
        })}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-zinc-900">
              Ingin memverifikasi cara kerja privasi LocalPDF?
            </h3>
            <p className="mt-1 text-sm text-zinc-600">
              Pelajari arsitektur pemrosesan lokal dan cara memeriksa aktivitas
              jaringan secara mandiri di browser.
            </p>
          </div>
          <Link
            href="/privacy"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Buka Privacy Center
          </Link>
        </div>
      </section>
    </div>
  );
}