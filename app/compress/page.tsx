import { OfflineGate } from "@/components/shared/OfflineGate";
import { CompressTool } from "@/components/tools/CompressTool";

export default function CompressPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Compress PDF
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Perkecil ukuran file PDF secara lokal di browser sambil menjaga
          ketajaman teks dan elemen vektor.
        </p>
      </div>

      <OfflineGate toolName="Compress PDF">
        <CompressTool />
      </OfflineGate>
    </div>
  );
}