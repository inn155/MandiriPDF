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

  // 1. Jika Service Worker tersedia, tunggu hingga aktif dan verifikasi CacheStorage
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      if (registration) {
        await navigator.serviceWorker.ready;
        const cached = await checkWorkersInCacheStorage();
        if (cached) {
          return {
            ready: true,
            swActive: true,
            workersCachedInStorage: true,
          };
        }
      }
    } catch {
      // Lanjutkan ke pengecekan fallback
    }
  }

  // 2. Verifikasi ketersediaan kedua file worker lokal (mendukung mode dev & fallback)
  try {
    const responses = await Promise.all(
      REQUIRED_WORKER_PATHS.map((url) => fetch(url, { method: "HEAD" }))
    );

    const allOk = responses.every((res) => res.ok);
    if (!allOk) {
      return {
        ready: false,
        swActive: false,
        workersCachedInStorage: false,
        error:
          "Salah satu engine pemrosesan PDF lokal belum tersedia. Pastikan koneksi internet aktif saat pertama kali memuat halaman.",
      };
    }

    const cached = await checkWorkersInCacheStorage();
    return {
      ready: true,
      swActive: Boolean(navigator.serviceWorker?.controller),
      workersCachedInStorage: cached,
    };
  } catch {
    return {
      ready: false,
      swActive: false,
      workersCachedInStorage: false,
      error:
        "Gagal memuat komponen pemrosesan PDF lokal karena perangkat offline sebelum aset tersimpan di cache. Hubungkan ke internet lalu muat ulang halaman sekali.",
    };
  }
}