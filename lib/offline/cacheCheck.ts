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

export async function verifyOfflineReadiness(): Promise<OfflineReadinessReport> {
  if (typeof window === "undefined") {
    return { ready: false, swActive: false, workersCachedInStorage: false };
  }

  const isProduction = process.env.NODE_ENV === "production";

  // Pada produksi, wajib pastikan Service Worker aktif & worker masuk CacheStorage
  if (isProduction && "serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;

      const cached = await checkWorkersInCacheStorage();
      if (!cached) {
        return {
          ready: false,
          swActive: true,
          workersCachedInStorage: false,
          error:
            "Aset offline belum tersimpan lengkap di cache browser. Hubungkan ke internet lalu muat ulang halaman (Ctrl+Shift+R).",
        };
      }

      return {
        ready: true,
        swActive: true,
        workersCachedInStorage: true,
      };
    } catch {
      return {
        ready: false,
        swActive: false,
        workersCachedInStorage: false,
        error:
          "Gagal mengaktifkan Service Worker untuk mode offline. Pastikan browser tidak dalam mode Private/Incognito yang memblokir penyimpanan cache.",
      };
    }
  }

  // Fallback untuk mode development (pnpm dev) menggunakan GET, bukan HEAD
  try {
    const responses = await Promise.all(
      REQUIRED_WORKER_PATHS.map((url) => fetch(url, { method: "GET" }))
    );

    const allOk = responses.every((res) => res.ok);
    if (!allOk) {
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