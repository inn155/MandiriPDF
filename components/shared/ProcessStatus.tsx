"use client";

import { Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProcessStatusProps {
  progress: number | null; // 0-100 atau null jika indeterminate
  statusText: string;
  onCancel?: () => void;
}

export function ProcessStatus({
  progress,
  statusText,
  onCancel,
}: ProcessStatusProps) {
  const hasDeterminateProgress =
    typeof progress === "number" && !Number.isNaN(progress);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Loader2
            className="h-5 w-5 animate-spin text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-zinc-900">{statusText}</p>
            <p className="text-xs leading-relaxed text-zinc-500">
              Proses berjalan di perangkat Anda. Durasinya bergantung pada
              ukuran file dan kemampuan perangkat.
            </p>
          </div>
        </div>

        {onCancel && (
          <Button
            type="button"
            onClick={onCancel}
            variant="outline"
            size="sm"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Batalkan</span>
          </Button>
        )}
      </div>

      {hasDeterminateProgress ? (
        <div className="mt-4 space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <div className="flex justify-end text-xs font-medium text-zinc-600">
            {Math.round(progress)}%
          </div>
        </div>
      ) : (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-zinc-900" />
        </div>
      )}
    </div>
  );
}
