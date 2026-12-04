import { OfflineGate } from "@/components/shared/OfflineGate";
import { MergeTool } from "@/components/tools/MergeTool";

export default function MergePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Gabung PDF
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Gabungkan PDF, atur urutan, dan pilih halaman langsung di browser.
        </p>
      </div>

      <OfflineGate toolName="Gabung PDF">
        <MergeTool />
      </OfflineGate>
    </div>
  );
}
