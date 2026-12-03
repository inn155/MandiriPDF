import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  degrees,
} from "pdf-lib";
import {
  WorkerRequestMessage,
  WorkerResponseMessage,
  WorkerResultFile,
} from "../lib/pdf/types";
import {
  READABILITY_BENCHMARKS,
  type CompressJobStats,
  type CompressWorkerPayload,
  type CompressionSettings,
} from "../lib/pdf/compressPresets";

interface WorkerScope {
  onmessage: ((event: MessageEvent<WorkerRequestMessage>) => void) | null;
  postMessage: (
    message: WorkerResponseMessage,
    transfer?: Transferable[]
  ) => void;
}

export interface SplitWorkerPayload {
  buffer: ArrayBuffer;
  plans: { name: string; pages: number[] }[];
}

export type MergePageSizeOption = "original" | "a4" | "letter";
export type MergeOrientationOption = "original" | "portrait" | "landscape";

export interface MergeWorkerDocument {
  name: string;
  buffer: ArrayBuffer;
  pages: number[];
}

export interface MergeWorkerPayload {
  documents: MergeWorkerDocument[];
  outputName: string;
  pageSize: MergePageSizeOption;
  orientation: MergeOrientationOption;
}

const ctx = self as unknown as WorkerScope;

function postResponse(
  message: WorkerResponseMessage,
  transfer: Transferable[] = []
) {
  ctx.postMessage(message, transfer);
}

function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}

function toPlainUint8Array(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

// ============================================================================
// 1. SPLIT HANDLER
// ============================================================================
async function handleSplitJob(jobId: string, payload: SplitWorkerPayload) {
  postResponse({
    type: "PROGRESS",
    jobId,
    progress: 5,
    statusText: "Membaca struktur dokumen PDF sumber...",
  });

  const sourceDoc = await PDFDocument.load(payload.buffer, {
    ignoreEncryption: false,
  });

  const totalPlans = payload.plans.length;
  const outputFiles: WorkerResultFile[] = [];
  const transferBuffers: ArrayBuffer[] = [];

  for (let i = 0; i < totalPlans; i++) {
    const plan = payload.plans[i];
    const progressPct = Math.round(10 + ((i + 1) / totalPlans) * 85);

    postResponse({
      type: "PROGRESS",
      jobId,
      progress: progressPct,
      statusText: `Membuat file ${i + 1} dari ${totalPlans}: ${plan.name}`,
    });

    const newDoc = await PDFDocument.create();
    const zeroBasedIndices = plan.pages.map((p) => p - 1);
    const copiedPages = await newDoc.copyPages(sourceDoc, zeroBasedIndices);

    for (const page of copiedPages) {
      newDoc.addPage(page);
    }

    const savedBytes = await newDoc.save();
    const exactBuffer = toExactArrayBuffer(savedBytes);

    outputFiles.push({
      name: plan.name,
      buffer: exactBuffer,
      pageCount: plan.pages.length,
    });
    transferBuffers.push(exactBuffer);
  }

  postResponse(
    {
      type: "SUCCESS",
      jobId,
      files: outputFiles,
    },
    transferBuffers
  );
}

// ============================================================================
// 2. MERGE HANDLER
// ============================================================================
function getTargetDimensions(
  pageSize: Exclude<MergePageSizeOption, "original">,
  orientation: MergeOrientationOption,
  sourceWidth: number,
  sourceHeight: number
): [number, number] {
  const baseW = pageSize === "a4" ? 595.28 : 612;
  const baseH = pageSize === "a4" ? 841.89 : 792;

  const shortSide = Math.min(baseW, baseH);
  const longSide = Math.max(baseW, baseH);

  if (orientation === "portrait") return [shortSide, longSide];
  if (orientation === "landscape") return [longSide, shortSide];

  return sourceWidth > sourceHeight
    ? [longSide, shortSide]
    : [shortSide, longSide];
}

async function handleMergeJob(jobId: string, payload: MergeWorkerPayload) {
  postResponse({
    type: "PROGRESS",
    jobId,
    progress: 5,
    statusText: "Menyiapkan dokumen gabungan baru...",
  });

  const mergedDoc = await PDFDocument.create();
  const totalDocs = payload.documents.length;
  let totalMergedPages = 0;

  for (let d = 0; d < totalDocs; d++) {
    const docItem = payload.documents[d];
    const progressPct = Math.round(10 + ((d + 1) / totalDocs) * 75);

    postResponse({
      type: "PROGRESS",
      jobId,
      progress: progressPct,
      statusText: `Memproses dokumen ${d + 1} dari ${totalDocs}: ${docItem.name}`,
    });

    const srcDoc = await PDFDocument.load(docItem.buffer, {
      ignoreEncryption: false,
    });
    const zeroBasedIndices = docItem.pages.map((p) => p - 1);

    if (payload.pageSize === "original") {
      const copiedPages = await mergedDoc.copyPages(srcDoc, zeroBasedIndices);

      for (const page of copiedPages) {
        if (payload.orientation !== "original") {
          const { width, height } = page.getSize();
          const currentAngle = page.getRotation().angle;
          const isRotated90 = Math.abs(currentAngle % 180) === 90;
          const visualWidth = isRotated90 ? height : width;
          const visualHeight = isRotated90 ? width : height;

          const wantLandscape = payload.orientation === "landscape";
          const currentlyLandscape = visualWidth > visualHeight;

          if (wantLandscape !== currentlyLandscape) {
            page.setRotation(degrees((currentAngle + 90) % 360));
          }
        }
        mergedDoc.addPage(page);
        totalMergedPages++;
      }
    } else {
      for (const pageIdx of zeroBasedIndices) {
        const srcPage = srcDoc.getPage(pageIdx);
        const { width: rawW, height: rawH } = srcPage.getSize();
        const angle = srcPage.getRotation().angle;
        const isRotated90 = Math.abs(angle % 180) === 90;
        const visualW = isRotated90 ? rawH : rawW;
        const visualH = isRotated90 ? rawW : rawH;

        const [targetW, targetH] = getTargetDimensions(
          payload.pageSize,
          payload.orientation,
          visualW,
          visualH
        );

        const newPage = mergedDoc.addPage([targetW, targetH]);
        try {
          const embeddedPage = await mergedDoc.embedPage(srcPage);
          const scale = Math.min(
            targetW / embeddedPage.width,
            targetH / embeddedPage.height
          );
          const drawW = embeddedPage.width * scale;
          const drawH = embeddedPage.height * scale;
          const offsetX = (targetW - drawW) / 2;
          const offsetY = (targetH - drawH) / 2;

          newPage.drawPage(embeddedPage, {
            x: offsetX,
            y: offsetY,
            width: drawW,
            height: drawH,
          });
        } catch {
          // Lewati halaman tanpa content stream
        }
        totalMergedPages++;
      }
    }
  }

  postResponse({
    type: "PROGRESS",
    jobId,
    progress: 92,
    statusText: "Menyusun file PDF akhir...",
  });

  const savedBytes = await mergedDoc.save();
  const exactBuffer = toExactArrayBuffer(savedBytes);

  const safeName = payload.outputName.toLowerCase().endsWith(".pdf")
    ? payload.outputName
    : `${payload.outputName}.pdf`;

  postResponse(
    {
      type: "SUCCESS",
      jobId,
      files: [
        {
          name: safeName,
          buffer: exactBuffer,
          pageCount: totalMergedPages,
        },
      ],
    },
    [exactBuffer]
  );
}

// ============================================================================
// 3. COMPRESS HANDLER (Native pdf-lib + OffscreenCanvas)
// ============================================================================
function getSingleFilterName(dict: PDFDict): string | null {
  const filterObj = dict.get(PDFName.of("Filter"));
  if (!filterObj) return null;
  if (filterObj instanceof PDFName) {
    return filterObj.asString();
  }
  if (filterObj instanceof PDFArray && filterObj.size() === 1) {
    const first = filterObj.get(0);
    if (first instanceof PDFName) return first.asString();
  }
  return null;
}

async function inflateDeflateBytes(
  compressed: Uint8Array
): Promise<Uint8Array<ArrayBuffer>> {
  const ds = new DecompressionStream("deflate");
  const writer = ds.writable.getWriter();
  void writer.write(toPlainUint8Array(compressed));
  void writer.close();
  const buffer = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buffer);
}

function buildImageReferencePageMap(
  pdfDoc: PDFDocument
): Map<string, { widthPt: number; heightPt: number }> {
  const map = new Map<string, { widthPt: number; heightPt: number }>();
  const pages = pdfDoc.getPages();

  for (const page of pages) {
    const { width, height } = page.getSize();
    const resources = page.node.Resources();
    if (!resources) continue;

    const xobjectEntry = resources.lookup(PDFName.of("XObject"));
    if (!(xobjectEntry instanceof PDFDict)) continue;

    for (const [, val] of xobjectEntry.entries()) {
      if (val instanceof PDFRef) {
        const key = val.toString();
        const existing = map.get(key);
        if (!existing || width * height > existing.widthPt * existing.heightPt) {
          map.set(key, { widthPt: width, heightPt: height });
        }
      }
    }
  }

  return map;
}

async function reencodeImageStream(
  rawStream: PDFRawStream,
  pageSizePt: { widthPt: number; heightPt: number },
  settings: CompressionSettings
): Promise<{
  bytes: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
} | null> {
  if (typeof OffscreenCanvas === "undefined") {
    return null;
  }

  const dict = rawStream.dict;

  // Lewati mask atau gambar dengan alpha transparency agar tidak merusak visual
  if (
    dict.has(PDFName.of("SMask")) ||
    dict.has(PDFName.of("Mask")) ||
    String(dict.get(PDFName.of("ImageMask"))) === "true"
  ) {
    return null;
  }

  const widthObj = dict.get(PDFName.of("Width"));
  const heightObj = dict.get(PDFName.of("Height"));
  if (!(widthObj instanceof PDFNumber) || !(heightObj instanceof PDFNumber)) {
    return null;
  }

  const origW = widthObj.asNumber();
  const origH = heightObj.asNumber();

  // Abaikan ikon mikro
  if (origW < 40 || origH < 40) {
    return null;
  }

  const filterName = getSingleFilterName(dict);
  const rawBytes = rawStream.getContents();

  let sourceCanvas: OffscreenCanvas | null = null;

  try {
    if (filterName === "/DCTDecode") {
      const blob = new Blob([toPlainUint8Array(rawBytes)], {
        type: "image/jpeg",
      });
      const bitmap = await createImageBitmap(blob);
      sourceCanvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const sCtx = sourceCanvas.getContext("2d");
      if (!sCtx) {
        bitmap.close();
        return null;
      }
      sCtx.drawImage(bitmap, 0, 0);
      bitmap.close();
    } else if (
      filterName === "/FlateDecode" &&
      !dict.has(PDFName.of("DecodeParms"))
    ) {
      const csObj = dict.get(PDFName.of("ColorSpace"));
      const csName = csObj instanceof PDFName ? csObj.asString() : null;
      const bpcObj = dict.get(PDFName.of("BitsPerComponent"));
      const bpc = bpcObj instanceof PDFNumber ? bpcObj.asNumber() : 8;

      if (
        bpc !== 8 ||
        (csName !== "/DeviceRGB" && csName !== "/DeviceGray")
      ) {
        return null;
      }

      const channels = csName === "/DeviceRGB" ? 3 : 1;
      const expectedLen = origW * origH * channels;
      const inflated = await inflateDeflateBytes(rawBytes);
      if (inflated.byteLength < expectedLen) {
        return null;
      }

      const rgba = new Uint8ClampedArray(origW * origH * 4);
      if (channels === 3) {
        for (let i = 0, p = 0; i < origW * origH; i++, p += 3) {
          const o = i * 4;
          rgba[o] = inflated[p];
          rgba[o + 1] = inflated[p + 1];
          rgba[o + 2] = inflated[p + 2];
          rgba[o + 3] = 255;
        }
      } else {
        for (let i = 0; i < origW * origH; i++) {
          const o = i * 4;
          const v = inflated[i];
          rgba[o] = v;
          rgba[o + 1] = v;
          rgba[o + 2] = v;
          rgba[o + 3] = 255;
        }
      }

      sourceCanvas = new OffscreenCanvas(origW, origH);
      const sCtx = sourceCanvas.getContext("2d");
      if (!sCtx) return null;
      sCtx.putImageData(new ImageData(rgba, origW, origH), 0, 0);
    } else {
      return null;
    }

    // Hitung dimensi target berdasarkan maxDpi (jika diaktifkan)
    let targetW = origW;
    let targetH = origH;

    if (settings.maxDpi && settings.maxDpi > 0) {
      const maxDimPt = Math.max(pageSizePt.widthPt, pageSizePt.heightPt);
      const maxAllowedPx = Math.max(
        240,
        Math.round((maxDimPt / 72) * settings.maxDpi)
      );
      const longestSide = Math.max(origW, origH);

      if (longestSide > maxAllowedPx) {
        const ratio = maxAllowedPx / longestSide;
        targetW = Math.max(1, Math.round(origW * ratio));
        targetH = Math.max(1, Math.round(origH * ratio));
      }
    }

    const outCanvas = new OffscreenCanvas(targetW, targetH);
    const outCtx = outCanvas.getContext("2d");
    if (!outCtx) return null;

    outCtx.fillStyle = "#ffffff";
    outCtx.fillRect(0, 0, targetW, targetH);
    outCtx.drawImage(sourceCanvas, 0, 0, targetW, targetH);

    // Bebaskan kanvas sumber segera
    sourceCanvas.width = 0;
    sourceCanvas.height = 0;

    if (settings.grayscale) {
      const imgData = outCtx.getImageData(0, 0, targetW, targetH);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const lum = Math.round(
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        );
        data[i] = lum;
        data[i + 1] = lum;
        data[i + 2] = lum;
      }
      outCtx.putImageData(imgData, 0, 0);
    }

    const encodedBlob = await outCanvas.convertToBlob({
      type: "image/jpeg",
      quality: settings.imageQuality,
    });

    outCanvas.width = 0;
    outCanvas.height = 0;

    const encodedBuffer = await encodedBlob.arrayBuffer();
    const encodedBytes = new Uint8Array(encodedBuffer);

    // Hanya ganti jika ukuran byte benar-benar menyusut
    if (encodedBytes.byteLength >= rawBytes.byteLength) {
      return null;
    }

    return {
      bytes: encodedBytes,
      width: targetW,
      height: targetH,
    };
  } catch {
    return null;
  }
}

async function runSingleCompressionPass(
  sourceBuffer: ArrayBuffer,
  settings: CompressionSettings,
  onImageProgress?: (done: number, total: number) => void
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  imagesFound: number;
  imagesOptimized: number;
}> {
  const pdfDoc = await PDFDocument.load(sourceBuffer, {
    ignoreEncryption: false,
    updateMetadata: false,
  });

  if (settings.removeMetadata) {
    pdfDoc.setTitle("");
    pdfDoc.setAuthor("");
    pdfDoc.setSubject("");
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer("");
    pdfDoc.setCreator("");
    pdfDoc.catalog.delete(PDFName.of("Metadata"));
  }

  const refPageMap = buildImageReferencePageMap(pdfDoc);
  const indirectObjects = pdfDoc.context.enumerateIndirectObjects();

  const imageEntries: [PDFRef, PDFRawStream][] = [];
  for (const [ref, obj] of indirectObjects) {
    if (obj instanceof PDFRawStream) {
      const subtype = obj.dict.get(PDFName.of("Subtype"));
      if (subtype === PDFName.of("Image")) {
        imageEntries.push([ref, obj]);
      }
    }
  }

  let imagesOptimized = 0;

  for (let i = 0; i < imageEntries.length; i++) {
    const [ref, rawStream] = imageEntries[i];
    if (onImageProgress) {
      onImageProgress(i + 1, imageEntries.length);
    }

    const pagePt = refPageMap.get(ref.toString()) ?? {
      widthPt: 595.28,
      heightPt: 841.89,
    };

    const reencoded = await reencodeImageStream(rawStream, pagePt, settings);
    if (reencoded) {
      // JFIF dari OffscreenCanvas menggunakan 3 komponen warna (termasuk saat grayscale R=G=B)
      const replacementStream = pdfDoc.context.stream(reencoded.bytes, {
        Type: "XObject",
        Subtype: "Image",
        Width: reencoded.width,
        Height: reencoded.height,
        ColorSpace: "DeviceRGB",
        BitsPerComponent: 8,
        Filter: "DCTDecode",
      });
      pdfDoc.context.assign(ref, replacementStream);
      imagesOptimized++;
    }
  }

  const savedBytes = await pdfDoc.save({
    useObjectStreams: settings.optimizeStructure,
  });

  return {
    bytes: savedBytes,
    pageCount: pdfDoc.getPageCount(),
    imagesFound: imageEntries.length,
    imagesOptimized,
  };
}

function interpolateCompressionSettings(
  base: CompressionSettings,
  aggressiveness: number // 0 = pengaturan awal, 1 = batas ekstrem (5% quality, 36 DPI)
): CompressionSettings {
  const t = Math.min(1, Math.max(0, aggressiveness));
  const minQ = READABILITY_BENCHMARKS.EXTREME_MIN_QUALITY;
  const minDpi = READABILITY_BENCHMARKS.EXTREME_MIN_DPI;

  const startQ = Math.max(minQ, base.imageQuality);
  const imageQuality = Number((startQ - t * (startQ - minQ)).toFixed(2));

  let maxDpi: number | null = base.maxDpi;
  if (t > 0) {
    const startDpi = base.maxDpi ?? 220;
    const clampedStartDpi = Math.max(minDpi, startDpi);
    maxDpi = Math.round(clampedStartDpi - t * (clampedStartDpi - minDpi));
  }

  return {
    ...base,
    imageQuality,
    maxDpi,
  };
}

async function handleCompressJob(
  jobId: string,
  payload: CompressWorkerPayload
) {
  const originalSize = payload.buffer.byteLength;
  const targetSize = payload.targetSizeBytes;

  postResponse({
    type: "PROGRESS",
    jobId,
    progress: 5,
    statusText: "Menganalisis struktur dan objek gambar dalam PDF...",
  });

  let activeSettings: CompressionSettings = { ...payload.settings };
  let bestResult = await runSingleCompressionPass(
    payload.buffer,
    activeSettings,
    (done, total) => {
      const pct = Math.round(10 + (done / Math.max(1, total)) * 45);
      postResponse({
        type: "PROGRESS",
        jobId,
        progress: targetSize ? Math.round(pct * 0.6) : pct,
        statusText: `Mengoptimalkan gambar ${done} dari ${total}...`,
      });
    }
  );

  let iterationsUsed = 1;
  let hitStructuralFloor = false;

  if (targetSize && bestResult.bytes.byteLength > targetSize) {
    // Uji batas kompresi paling ekstrem (Quality 5%, 36 DPI) untuk mengetahui batas fisik dokumen
    const extremeSettings = interpolateCompressionSettings(payload.settings, 1);
    const alreadyAtExtreme =
      activeSettings.imageQuality <= extremeSettings.imageQuality &&
      activeSettings.maxDpi === extremeSettings.maxDpi;

    if (!alreadyAtExtreme) {
      iterationsUsed++;
      postResponse({
        type: "PROGRESS",
        jobId,
        progress: 42,
        statusText: "Mengukur batas kompresi minimum dokumen...",
      });

      const extremeResult = await runSingleCompressionPass(
        payload.buffer,
        extremeSettings
      );

      if (extremeResult.bytes.byteLength > targetSize) {
        // Bahkan pada kualitas 5% dan 36 DPI ukuran masih di atas target (tertahan font/teks/vektor)
        hitStructuralFloor = true;
        if (extremeResult.bytes.byteLength < bestResult.bytes.byteLength) {
          bestResult = extremeResult;
          activeSettings = extremeSettings;
        }
      } else {
        // Solusi ada di antara t = 0 (terlalu besar) dan t = 1 (masuk target)
        bestResult = extremeResult;
        activeSettings = extremeSettings;

        let low = 0; // terlalu besar
        let high = 1; // sudah masuk target

        for (let step = 0; step < 4; step++) {
          const mid = (low + high) / 2;
          const candidateSettings = interpolateCompressionSettings(
            payload.settings,
            mid
          );
          iterationsUsed++;

          postResponse({
            type: "PROGRESS",
            jobId,
            progress: 50 + step * 10,
            statusText: `Menyesuaikan kualitas ke target ukuran (Iterasi ${iterationsUsed})...`,
          });

          const attempt = await runSingleCompressionPass(
            payload.buffer,
            candidateSettings
          );

          if (attempt.bytes.byteLength <= targetSize) {
            // Masuk target dengan kualitas lebih tinggi daripada kandidat sebelumnya
            bestResult = attempt;
            activeSettings = candidateSettings;
            high = mid;
          } else {
            // Masih di atas target, perlu lebih agresif
            low = mid;
          }
        }
      }
    } else {
      hitStructuralFloor = true;
    }
  }

  postResponse({
    type: "PROGRESS",
    jobId,
    progress: 95,
    statusText: "Menyusun dokumen PDF terkompresi...",
  });

  const exactBuffer = toExactArrayBuffer(bestResult.bytes);
  const safeName = payload.outputName.toLowerCase().endsWith(".pdf")
    ? payload.outputName
    : `${payload.outputName}.pdf`;

  const belowOptimalReadability =
    activeSettings.imageQuality < READABILITY_BENCHMARKS.OPTIMAL_MIN_QUALITY ||
    (activeSettings.maxDpi !== null &&
      activeSettings.maxDpi < READABILITY_BENCHMARKS.OPTIMAL_MIN_DPI);

  const stats: CompressJobStats = {
    originalSize,
    compressedSize: exactBuffer.byteLength,
    imagesFound: bestResult.imagesFound,
    imagesOptimized: bestResult.imagesOptimized,
    targetSizeBytes: targetSize,
    targetReached: targetSize ? exactBuffer.byteLength <= targetSize : true,
    hitStructuralFloor,
    belowOptimalReadability,
    iterationsUsed,
    appliedQuality: activeSettings.imageQuality,
    appliedDpi: activeSettings.maxDpi,
  };

  postResponse(
    {
      type: "SUCCESS",
      jobId,
      files: [
        {
          name: safeName,
          buffer: exactBuffer,
          pageCount: bestResult.pageCount,
        },
      ],
      meta: stats as unknown as Record<string, unknown>,
    },
    [exactBuffer]
  );
}

// ============================================================================
// ROUTER UTAMA WORKER
// ============================================================================
ctx.onmessage = async (event: MessageEvent<WorkerRequestMessage>) => {
  const { type, jobId, payload } = event.data;

  try {
    if (type === "SPLIT") {
      await handleSplitJob(jobId, payload as SplitWorkerPayload);
      return;
    }

    if (type === "MERGE") {
      await handleMergeJob(jobId, payload as MergeWorkerPayload);
      return;
    }

    if (type === "COMPRESS") {
      await handleCompressJob(jobId, payload as CompressWorkerPayload);
      return;
    }
  } catch (err) {
    postResponse({
      type: "ERROR",
      jobId,
      title: `Gagal Memproses ${type} PDF`,
      message:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses struktur dokumen PDF.",
      actionHint:
        "Pastikan file tidak rusak dan coba kembali dengan ukuran dokumen yang lebih kecil.",
    });
  }
};