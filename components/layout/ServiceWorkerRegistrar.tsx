"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // Jangan daftarkan SW pada mode development agar tidak mengganggu hot-reload
    if (process.env.NODE_ENV !== "production") {
      return;
    }

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch(() => {
        // Kegagalan registrasi SW ditangani secara aman oleh OfflineGate
      });
  }, []);

  return null;
}