"use client";

import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";

let workerConfigured = false;

function ensurePdfWorker() {
  if (typeof window === "undefined" || workerConfigured) return;
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/workers/pdf.worker.min.mjs";
  workerConfigured = true;
}

const documentCache = new WeakMap<File, Promise<PDFDocumentProxy>>();

export function getPdfDocument(file: File): Promise<PDFDocumentProxy> {
  ensurePdfWorker();

  const existing = documentCache.get(file);
  if (existing) return existing;

  const loadPromise = file.arrayBuffer().then((buffer) => {
    const docParams = {
      data: new Uint8Array(buffer),
      isEvalSupported: false,
    };
    const loadingTask = pdfjsLib.getDocument(
      docParams as unknown as Parameters<typeof pdfjsLib.getDocument>[0]
    );
    return loadingTask.promise;
  });

  documentCache.set(file, loadPromise);
  return loadPromise;
}

export async function renderPageToDataUrl(
  file: File,
  pageNumber: number,
  scale = 0.35
): Promise<string> {
  const pdf = await getPdfDocument(file);
  const page = await pdf.getPage(pageNumber);

  try {
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });

    if (!context) {
      throw new Error("Canvas 2D context tidak tersedia.");
    }

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      canvasContext: context,
      viewport,
    }).promise;

    const dataUrl = canvas.toDataURL("image/jpeg", 0.75);

    canvas.width = 0;
    canvas.height = 0;

    return dataUrl;
  } finally {
    page.cleanup();
  }
}