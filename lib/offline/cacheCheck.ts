export interface OfflineReadinessReport {
  ready: boolean;
  swActive: boolean;
  workersCachedInStorage: boolean;
  error?: string;
}

const REQUIRED_WORKER_PATHS = [
  "/workers/pdf.worker.min.mjs",
  "/workers/localpdf.worker.js",
];

async function checkWorkersInCacheStorage(): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) {
    return false;
  }

  try {
    const cacheKeys = await caches.keys();
    const localPdfCaches = cacheKeys.filter((k) =>
      k.startsWith("localpdf-static-")
    );
    if (localPdfCaches.length === 0) return false;

    for (const workerPath of REQUIRED_WORKER_PATHS) {
      let found = false;
      for (const cacheKey of localPdfCaches) {
        const cache = await caches.open(cacheKey);
        const match = await cache.match(workerPath);
        if (match) {
          found = true;
          break;
        }
      }
      if (!found) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function waitForWorkersInCache(timeoutMs = 12000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkWorkersInCacheStorage()) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  return false;
}

export async function verifyOfflineReadiness(): Promise<OfflineReadinessReport> {
  if (typeof window === "undefined") {
    return { ready: false, swActive: false, workersCachedInStorage: false };
  }

  // 1. Jika sudah tersimpan di CacheStorage (kunjungan berikutnya / mode offline), langsung siap
  const alreadyCached = await checkWorkersInCacheStorage();
  if (alreadyCached) {
    return {
      ready: true,
      swActive: Boolean(navigator.serviceWorker?.controller),
      workersCachedInStorage: true,
    };
  }

  const isProduction = process.env.NODE_ENV === "production";

  // 2. Pada mode produksi, daftarkan Service Worker dan tunggu proses caching selesai
  if (isProduction && "serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });

      if (reg.waiting) {
        reg.waiting.postMessage({ type: "SKIP_WAITING" });
      }

      const cachedAfterInstall = await waitForWorkersInCache(12000);
      if (cachedAfterInstall) {
        return {
          ready: true,
          swActive: true,
          workersCachedInStorage: true,
        };
      }

      return {
        ready: false,
        swActive: Boolean(reg.active),
        workersCachedInStorage: false,
        error:
          "Pengunduhan aset offline memakan waktu lebih lama dari biasanya atau terputus. Pastikan koneksi internet stabil lalu muat ulang halaman.",
      };
    } catch (err) {
      const detail = err instanceof Error ? ` (${err.message})` : "";
      return {
        ready: false,
        swActive: false,
        workersCachedInStorage: false,
        error: `Gagal mengaktifkan Service Worker untuk mode offline${detail}. Pastikan tidak membuka situs dalam mode Private/Incognito.`,
      };
    }
  }

  // 3. Fallback untuk mode development (pnpm dev)
  try {
    const responses = await Promise.all(
      REQUIRED_WORKER_PATHS.map((url) => fetch(url, { method: "GET" }))
    );

    if (!responses.every((res) => res.ok)) {
      return {
        ready: false,
        swActive: false,
        workersCachedInStorage: false,
        error:
          "Engine pemrosesan PDF lokal tidak ditemukan. Jalankan pnpm run copy-worker dan pnpm run build:worker.",
      };
    }

    return {
      ready: true,
      swActive: false,
      workersCachedInStorage: false,
    };
  } catch {
    return {
      ready: false,
      swActive: false,
      workersCachedInStorage: false,
      error:
        "Tidak dapat memuat engine PDF lokal. Periksa koneksi atau muat ulang halaman.",
    };
  }
}