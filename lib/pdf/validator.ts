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
        title: "Ukuran File Melebihi Batas Aman Browser",
        message: `File "${file.name}" berukuran ${formatBytes(file.size)}, melebihi batas maksimal ${formatBytes(HARD_SIZE_LIMIT_BYTES)}.`,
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
          title: "Bukan Dokumen PDF yang Valid",
          message: `File "${file.name}" tidak memiliki struktur header PDF yang sah meskipun berekstensi .pdf.`,
          actionHint:
            "Pastikan file benar-benar dokumen PDF dan bukan file gambar atau dokumen lain yang diubah namanya.",
        },
      };
    }
  } catch {
    return {
      ok: false,
      error: {
        code: "PARSE_FAILED",
        title: "Gagal Membaca File",
        message: `Browser tidak dapat membaca "${file.name}".`,
        actionHint: "Periksa izin akses file atau salin file ke penyimpanan lokal terlebih dahulu.",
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
          title: "PDF Tidak Memiliki Halaman",
          message: `Dokumen "${file.name}" terbaca memiliki 0 halaman.`,
          actionHint: "Pilih dokumen PDF lain yang memiliki minimal 1 halaman.",
        },
      };
    }

    const warning =
      file.size > SOFT_SIZE_LIMIT_BYTES
        ? `Ukuran file cukup besar (${formatBytes(file.size)}). Pemrosesan mungkin memakan waktu lebih lama terutama di perangkat mobile.`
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
          title: "Dokumen PDF Terenkripsi / Terkunci Password",
          message: `File "${file.name}" dilindungi kata sandi atau pembatasan enkripsi.`,
          actionHint:
            "Buka kunci (hapus password) dokumen PDF tersebut terlebih dahulu sebelum memprosesnya di LocalPDF.",
        },
      };
    }

    return {
      ok: false,
      error: {
        code: "PARSE_FAILED",
        title: "Struktur PDF Rusak atau Tidak Didukung",
        message: `Gagal memuat struktur internal "${file.name}". File kemungkinan terpotong atau korup.`,
        actionHint:
          "Coba buka file di PDF viewer lalu simpan ulang (Print to PDF) sebelum memprosesnya kembali.",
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