import { OfflineGate } from "@/components/shared/OfflineGate";
import { SplitTool } from "@/components/tools/SplitTool";

export default function SplitPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Pisah PDF
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Pisahkan PDF menjadi beberapa file atau pilih halaman tertentu.
        </p>
      </div>

      <OfflineGate toolName="Pisah PDF">
        <SplitTool />
      </OfflineGate>
    </div>
  );
}
