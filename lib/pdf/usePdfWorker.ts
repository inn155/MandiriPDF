"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  WorkerRequestMessage,
  WorkerResponseMessage,
  WorkerResultFile,
} from "./types";

interface WorkerJobResult {
  files: WorkerResultFile[];
  meta?: Record<string, unknown>;
}

interface WorkerJobError {
  title: string;
  message: string;
  actionHint: string;
}

export function usePdfWorker() {
  const workerRef = useRef<Worker | null>(null);
  const activeJobIdRef = useRef<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState<WorkerJobError | null>(null);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    activeJobIdRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      terminateWorker();
    };
  }, [terminateWorker]);

  const cancel = useCallback(() => {
    terminateWorker();
    setIsProcessing(false);
    setProgress(null);
    setStatusText("");
  }, [terminateWorker]);

  const runJob = useCallback(
    (
      type: WorkerRequestMessage["type"],
      payload: unknown,
      transfer: Transferable[] = []
    ): Promise<WorkerJobResult | null> => {
      terminateWorker();

      const jobId = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      activeJobIdRef.current = jobId;

      setIsProcessing(true);
      setProgress(0);
      setStatusText("Memulai pemrosesan lokal...");
      setError(null);

      return new Promise((resolve) => {

        const worker = new Worker("/workers/localpdf.worker.js");
        workerRef.current = worker;

        worker.onmessage = (event: MessageEvent<WorkerResponseMessage>) => {
          const msg = event.data;
          if (msg.jobId !== activeJobIdRef.current) return;

          if (msg.type === "PROGRESS") {
            setProgress(msg.progress);
            setStatusText(msg.statusText);
          } else if (msg.type === "SUCCESS") {
            setIsProcessing(false);
            setProgress(100);
            resolve({ files: msg.files, meta: msg.meta });
          } else if (msg.type === "ERROR") {
            setIsProcessing(false);
            setProgress(null);
            setError({
              title: msg.title,
              message: msg.message,
              actionHint: msg.actionHint,
            });
            resolve(null);
          }
        };

        worker.onerror = (err) => {
          if (activeJobIdRef.current !== jobId) return;
          setIsProcessing(false);
          setProgress(null);
          setError({
            title: "Worker Mengalami Crash",
            message:
              err.message ||
              "Proses dihentikan oleh browser (kemungkinan batas memori tercapai).",
            actionHint:
              "Muat ulang halaman dan coba dengan dokumen berjumlah halaman lebih sedikit.",
          });
          resolve(null);
        };

        const request: WorkerRequestMessage = { type, jobId, payload };
        worker.postMessage(request, transfer);
      });
    },
    [terminateWorker]
  );

  return {
    isProcessing,
    progress,
    statusText,
    error,
    clearError: () => setError(null),
    runJob,
    cancel,
  };
}