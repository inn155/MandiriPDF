import { OfflineGate } from "@/components/shared/OfflineGate";
import { MergeTool } from "@/components/tools/MergeTool";

export default function MergePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Merge PDF
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Gabungkan beberapa dokumen PDF, atur urutan file, dan pilih halaman
          tertentu secara lokal di browser.
        </p>
      </div>

      <OfflineGate toolName="Merge PDF">
        <MergeTool />
      </OfflineGate>
    </div>
  );
}