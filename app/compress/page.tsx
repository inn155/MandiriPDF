import { OfflineGate } from "@/components/shared/OfflineGate";
import { CompressTool } from "@/components/tools/CompressTool";

export default function CompressPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Kompres PDF
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Kecilkan ukuran PDF langsung di browser, dengan teks tetap tajam.
        </p>
      </div>

      <OfflineGate toolName="Kompres PDF">
        <CompressTool />
      </OfflineGate>
    </div>
  );
}
