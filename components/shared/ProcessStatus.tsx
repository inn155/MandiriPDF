"use client";

import { Loader2, XCircle } from "lucide-react";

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
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
          <div>
            <p className="text-sm font-semibold text-zinc-900">{statusText}</p>
            <p className="text-xs text-zinc-500">
              Pemrosesan berlangsung secara lokal di background worker.
            </p>
          </div>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Batalkan</span>
          </button>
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