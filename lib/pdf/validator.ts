import { PDFDocument } from "pdf-lib";
import { PdfValidationError, ValidatedPdfFile } from "./types";

// Batas ukuran aman untuk pemrosesan di browser
const SOFT_SIZE_LIMIT_BYTES = 80 * 1024 * 1024; // 80 MB (peringatan)
const HARD_SIZE_LIMIT_BYTES = 250 * 1024 * 1024; // 250 MB (batas maksimal)

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i === 0 ? 0 : value >= 100 ? 0 : 1)} ${sizes[i]}`;
}

export async function validatePdfFile(
  file: File
): Promise<
  | { ok: true; data: ValidatedPdfFile }
  | { ok: false; error: PdfValidationError }
> {
  if (file.size === 0) {
    return {
      ok: false,
      error: {
        code: "EMPTY_PDF",
        title: "File Kosong (0 Byte)",
        message: `File "${file.name}" tidak memiliki isi data.`,
        actionHint: "Pilih dokumen PDF lain yang valid.",
      },
    };
  }

  if (file.size > HARD_SIZE_LIMIT_BYTES) {
    return {
      ok: false,
      error: {
        code: "FILE_TOO_LARGE",
        title: "File terlalu besar",
        message: `Ukuran ${file.name} melebihi batas ${formatBytes(HARD_SIZE_LIMIT_BYTES)}.`,
        actionHint:
          "Gunakan file dengan ukuran lebih kecil agar tab browser tidak kehabisan memori.",
      },
    };
  }

  // Cek 5 byte pertama untuk memastikan signature %PDF-
  try {
    const headerSlice = await file.slice(0, 5).arrayBuffer();
    const headerText = new TextDecoder("ascii").decode(headerSlice);
    if (!headerText.startsWith("%PDF-")) {
      return {
        ok: false,
        error: {
          code: "CORRUPTED_HEADER",
          title: "PDF tidak valid",
          message: `File ${file.name} bukan dokumen PDF yang valid.`,
          actionHint:
            "Pilih dokumen PDF yang valid.",
        },
      };
    }
  } catch {
    return {
      ok: false,
      error: {
        code: "PARSE_FAILED",
        title: "Gagal Membaca File",
          message: `File ${file.name} tidak dapat dibaca.`,
          actionHint: "Periksa izin file, lalu coba lagi.",
      },
    };
  }

  // Baca metadata & deteksi enkripsi menggunakan pdf-lib
  try {
    const buffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(buffer, {
      ignoreEncryption: false,
      updateMetadata: false,
    });

    const pageCount = pdfDoc.getPageCount();
    if (pageCount === 0) {
      return {
        ok: false,
        error: {
          code: "EMPTY_PDF",
          title: "PDF kosong",
          message: `File ${file.name} tidak memiliki halaman.`,
          actionHint: "Pilih PDF lain.",
        },
      };
    }

    const warning =
      file.size > SOFT_SIZE_LIMIT_BYTES
        ? `File cukup besar (${formatBytes(file.size)}). Prosesnya mungkin lebih lama.`
        : undefined;

    return {
      ok: true,
      data: {
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        size: file.size,
        pageCount,
        warning,
      },
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message.toLowerCase() : "";
    if (errMsg.includes("encrypted") || errMsg.includes("password")) {
      return {
        ok: false,
        error: {
          code: "ENCRYPTED_PDF",
          title: "PDF terkunci",
          message: `File ${file.name} dilindungi kata sandi.`,
          actionHint:
            "Hapus kata sandi PDF, lalu coba lagi di MandiriPDF.",
        },
      };
    }

    return {
      ok: false,
      error: {
        code: "PARSE_FAILED",
        title: "PDF tidak dapat dibaca",
        message: `File ${file.name} mungkin rusak atau tidak didukung.`,
        actionHint:
          "Buka PDF lalu simpan ulang sebelum mencoba lagi.",
      },
    };
  }
}

export function downloadBufferAsPdf(buffer: ArrayBuffer, filename: string) {
  const safeName = filename.toLowerCase().endsWith(".pdf")
    ? filename
    : `${filename}.pdf`;
  const blob = new Blob([new Uint8Array(buffer)], { type: "application/pdf" });
  triggerBlobDownload(blob, safeName);
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Tunda revoke agar browser mobile sempat memulai proses unduhan
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
