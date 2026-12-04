"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldAlert, WifiOff } from "lucide-react";
import { verifyOfflineReadiness } from "@/lib/offline/cacheCheck";
import { Button } from "@/components/ui/button";

interface OfflineGateProps {
  toolName: string;
  children: React.ReactNode;
}

const SESSION_KEY = "localpdf_offline_acknowledged";

export function OfflineGate({ toolName, children }: OfflineGateProps) {
  const [engineReady, setEngineReady] = useState(false);
  const [workersCached, setWorkersCached] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const saved = sessionStorage.getItem(SESSION_KEY) === "true";
    if (saved) setAcknowledged(true);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    let cancelled = false;

    async function runCheck() {
      const report = await verifyOfflineReadiness();
      if (cancelled) return;

      if (report.ready) {
        setEngineReady(true);
        setWorkersCached(report.workersCachedInStorage);
      } else {
        setEngineError(
          report.error ||
            "Komponen belum siap. Muat ulang halaman saat online."
        );
      }
    }

    void runCheck();

    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleConfirm = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setAcknowledged(true);
  };

  if (engineError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <h2 className="font-semibold">Komponen belum siap</h2>
            <p className="mt-1 text-sm text-red-800">{engineError}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!engineReady) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-10 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-600" />
        <p className="mt-3 text-sm font-medium text-zinc-800">
          Menyiapkan {toolName}...
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Memeriksa engine PDF dan cache browser.
        </p>
      </div>
    );
  }

  if (!acknowledged) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                Offline Ready
              </span>
              {workersCached && (
                <span className="inline-block rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                  Tersimpan di CacheStorage
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg font-semibold text-zinc-900">
              Siap digunakan offline
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
              Komponen sudah siap. Matikan internet sebelum memilih file untuk
              isolasi penuh.
            </p>
            <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                type="button"
                onClick={handleConfirm}
              >
                Saya Mengerti, Lanjutkan
              </Button>
              <span className="text-xs text-zinc-500">
                Status saat ini:{" "}
                <strong className="text-zinc-700">
                  {isOnline ? "Terhubung ke Internet" : "Offline (Terputus)"}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isOnline ? (
      <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Internet aktif.</strong> File tetap diproses di browser.
              Matikan koneksi untuk isolasi penuh.
            </span>
          </div>
          <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">
            {workersCached ? "Cached & Ready" : "Engine Ready"}
          </span>
        </div>
      ) : (
      <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              <strong>Mode offline.</strong> Pemrosesan berlangsung di perangkat
              Anda.
            </span>
          </div>
          <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">
            Offline Ready
          </span>
        </div>
      )}

      {children}
    </div>
  );
}
