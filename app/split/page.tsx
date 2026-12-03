import { OfflineGate } from "@/components/shared/OfflineGate";
import { SplitTool } from "@/components/tools/SplitTool";

export default function SplitPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Split PDF
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Pisahkan satu dokumen PDF menjadi beberapa file atau ekstrak halaman
          tertentu secara lokal di browser.
        </p>
      </div>

      <OfflineGate toolName="Split PDF">
        <SplitTool />
      </OfflineGate>
    </div>
  );
}