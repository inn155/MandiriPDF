"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";
import {
  FileText,
  Scissors,
  Download,
  Archive,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { ValidatedPdfFile, WorkerResultFile } from "@/lib/pdf/types";
import {
  formatBytes,
  downloadBufferAsPdf,
  triggerBlobDownload,
} from "@/lib/pdf/validator";
import {
  SplitMethod,
  computeSplitPlans,
  formatPagesToRangeString,
  parseSinglePageSelection,
} from "@/lib/pdf/splitUtils";
import { usePdfWorker } from "@/lib/pdf/usePdfWorker";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { PdfThumbnail } from "@/components/shared/PdfThumbnail";
import { ProcessStatus } from "@/components/shared/ProcessStatus";

const SPLIT_METHODS: {
  id: SplitMethod;
  label: string;
  desc: string;
}[] = [
  {
    id: "range",
    label: "By Page Range",
    desc: "Pisahkan berdasarkan rentang halaman tertentu (mis. 1-3, 4-6).",
  },
  {
    id: "every_n",
    label: "Every N Pages",
    desc: "Bagi dokumen otomatis setiap kelipatan sejumlah halaman.",
  },
  {
    id: "extract",
    label: "Extract Pages",
    desc: "Pilih halaman tertentu langsung lewat klik thumbnail atau nomor.",
  },
  {
    id: "half",
    label: "Split in Half",
    desc: "Bagi dokumen menjadi dua bagian sama rata di tengah.",
  },
  {
    id: "custom",
    label: "Custom Split",
    desc: "Tentukan sendiri titik potong pemisahan di antara thumbnail.",
  },
];

export function SplitTool() {
  const [pdfFile, setPdfFile] = useState<ValidatedPdfFile | null>(null);
  const [method, setMethod] = useState<SplitMethod>("range");

  // Parameter masing-masing metode
  const [rangeInput, setRangeInput] = useState("1-2");
  const [everyN, setEveryN] = useState(2);
  const [extractInput, setExtractInput] = useState("1");
  const [selectedPages, setSelectedPages] = useState<number[]>([1]);
  const [customBreakpoints, setCustomBreakpoints] = useState<number[]>([]);

  // Opsi output & penamaan
  const [combineIntoOne, setCombineIntoOne] = useState(false);
  const [customFileNames, setCustomFileNames] = useState<Record<string, string>>(
    {}
  );
  const [results, setResults] = useState<WorkerResultFile[] | null>(null);
  const [zipping, setZipping] = useState(false);

  const { isProcessing, progress, statusText, error, clearError, runJob, cancel } =
    usePdfWorker();

  function handleFileSelected(files: ValidatedPdfFile[]) {
    const file = files[0];
    if (!file) return;

    setPdfFile(file);
    setResults(null);
    setCustomFileNames({});
    clearError();

    // Inisialisasi default yang aman sesuai jumlah halaman
    const half = Math.max(1, Math.floor(file.pageCount / 2));
    setRangeInput(
      file.pageCount > 1 ? `1-${half}, ${half + 1}-${file.pageCount}` : "1"
    );
    setEveryN(Math.min(2, Math.max(1, file.pageCount - 1)));
    setExtractInput("1");
    setSelectedPages([1]);
    setCustomBreakpoints(file.pageCount > 1 ? [half] : []);
  }

  function handleResetFile() {
    cancel();
    setPdfFile(null);
    setResults(null);
    setCustomFileNames({});
    clearError();
  }

  // Sinkronisasi input teks Extract Pages -> Array halaman
  function handleExtractTextChange(val: string) {
    setExtractInput(val);
    setResults(null);
    if (!pdfFile) return;
    const parsed = parseSinglePageSelection(val, pdfFile.pageCount);
    if (!parsed.error) {
      setSelectedPages(parsed.pages);
    }
  }

  // Klik thumbnail pada mode Extract Pages
  function toggleExtractPage(pageNumber: number) {
    setResults(null);
    setSelectedPages((prev) => {
      const exists = prev.includes(pageNumber);
      const next = exists
        ? prev.filter((p) => p !== pageNumber)
        : [...prev, pageNumber].sort((a, b) => a - b);
      setExtractInput(formatPagesToRangeString(next));
      return next;
    });
  }

  // Toggle titik potong pada mode Custom Split
  function toggleBreakpoint(afterPage: number) {
    setResults(null);
    setCustomBreakpoints((prev) =>
      prev.includes(afterPage)
        ? prev.filter((b) => b !== afterPage)
        : [...prev, afterPage].sort((a, b) => a - b)
    );
  }

  const splitPlanResult = useMemo(() => {
    if (!pdfFile) return { plans: [] };
    return computeSplitPlans({
      baseName: pdfFile.name,
      totalPages: pdfFile.pageCount,
      method,
      rangeInput,
      everyN,
      selectedPages,
      customBreakpoints,
      combineOutputIntoOne: combineIntoOne,
    });
  }, [
    pdfFile,
    method,
    rangeInput,
    everyN,
    selectedPages,
    customBreakpoints,
    combineIntoOne,
  ]);

  // Peta nomor halaman -> label bagian untuk badge pada thumbnail
  const pageGroupBadgeMap = useMemo(() => {
    const map = new Map<number, string>();
    splitPlanResult.plans.forEach((plan, idx) => {
      plan.pages.forEach((p) => {
        if (method === "extract") {
          map.set(p, "Diekstrak");
        } else {
          map.set(p, `Bagian ${idx + 1}`);
        }
      });
    });
    return map;
  }, [splitPlanResult.plans, method]);

  async function handleExecuteSplit() {
    if (!pdfFile || splitPlanResult.plans.length === 0) return;
    setResults(null);

    const buffer = await pdfFile.file.arrayBuffer();
    const plansPayload = splitPlanResult.plans.map((plan) => {
      const rawName = (customFileNames[plan.id] || plan.defaultName).trim();
      const finalName = rawName.toLowerCase().endsWith(".pdf")
        ? rawName
        : `${rawName || plan.defaultName}.pdf`;
      return {
        name: finalName,
        pages: plan.pages,
      };
    });

    const jobResult = await runJob(
      "SPLIT",
      { buffer, plans: plansPayload },
      [buffer]
    );

    if (jobResult) {
      setResults(jobResult.files);
    }
  }

  async function handleDownloadAllZip() {
    if (!results || !pdfFile) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      results.forEach((file) => {
        zip.file(file.name, file.buffer);
      });
      const blob = await zip.generateAsync({ type: "blob" });
      const base = pdfFile.name.replace(/\.pdf$/i, "");
      triggerBlobDownload(blob, `${base}_split.zip`);
    } finally {
      setZipping(false);
    }
  }

  if (!pdfFile) {
    return (
      <FileDropzone
        multiple={false}
        label="Pilih atau seret file PDF yang ingin dipisahkan"
        helperText="Mendukung pemisahan rentang halaman, interval, ekstraksi visual, hingga ekspor ZIP."
        onFilesValidated={handleFileSelected}
      />
    );
  }

  const pageNumbers = Array.from(
    { length: pdfFile.pageCount },
    (_, i) => i + 1
  );

  return (
    <div className="space-y-6">
      {/* Info Dokumen Terpilih */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900">{pdfFile.name}</p>
            <p className="text-xs text-zinc-500">
              {formatBytes(pdfFile.size)} • {pdfFile.pageCount} halaman
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetFile}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Ganti File</span>
        </button>
      </div>

      {pdfFile.warning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {pdfFile.warning}
        </div>
      )}

      {/* Pemilihan Metode Split */}
      <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">
          1. Pilih Metode Pemisahan
        </h2>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {SPLIT_METHODS.map((m) => {
            const active = method === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMethod(m.id);
                  setResults(null);
                }}
                className={`flex flex-col rounded-lg border p-3 text-left transition-all cursor-pointer ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-zinc-50/50 text-zinc-800 hover:border-zinc-400 hover:bg-white"
                }`}
              >
                <span className="text-xs font-semibold">{m.label}</span>
                <span
                  className={`mt-1 text-[11px] leading-snug ${
                    active ? "text-zinc-300" : "text-zinc-500"
                  }`}
                >
                  {m.desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* Pengaturan Parameter Sesuai Metode */}
        <div className="mt-4 border-t border-zinc-100 pt-4">
          {method === "range" && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-800">
                Rentang Halaman (pisahkan setiap file dengan tanda koma)
              </label>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => {
                  setRangeInput(e.target.value);
                  setResults(null);
                }}
                placeholder="Contoh: 1-3, 4-6, 7"
                className="w-full max-w-md rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
              <p className="text-xs text-zinc-500">
                Setiap rentang yang dipisahkan koma akan menjadi satu file PDF
                tersendiri (kecuali opsi gabung diaktifkan).
              </p>
            </div>
          )}

          {method === "every_n" && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-800">
                Pisahkan setiap berapa halaman?
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, pdfFile.pageCount - 1)}
                  value={everyN}
                  onChange={(e) => {
                    setEveryN(Number(e.target.value));
                    setResults(null);
                  }}
                  className="w-28 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <span className="text-xs text-zinc-600">
                  halaman per file hasil
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Contoh: memasukkan angka <strong>{everyN || 1}</strong> akan
                membagi dokumen menjadi file-file berisi maksimal{" "}
                <strong>{everyN || 1}</strong> halaman.
              </p>
            </div>
          )}

          {method === "extract" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-zinc-800">
                    Halaman yang Diekstrak (ketik atau klik thumbnail di bawah)
                  </label>
                  <input
                    type="text"
                    value={extractInput}
                    onChange={(e) => handleExtractTextChange(e.target.value)}
                    placeholder="Contoh: 1, 3, 5-8"
                    className="w-full max-w-md rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPages(pageNumbers);
                      setExtractInput(`1-${pdfFile.pageCount}`);
                      setResults(null);
                    }}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Pilih Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPages([]);
                      setExtractInput("");
                      setResults(null);
                    }}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Hapus Pilihan
                  </button>
                </div>
              </div>
            </div>
          )}

          {method === "half" && (
            <p className="text-xs text-zinc-600">
              Dokumen {pdfFile.pageCount} halaman akan dibagi menjadi{" "}
              <strong>Bagian 1</strong> (halaman 1–
              {Math.ceil(pdfFile.pageCount / 2)}) dan <strong>Bagian 2</strong>{" "}
              (halaman {Math.ceil(pdfFile.pageCount / 2) + 1}–{pdfFile.pageCount}
              ).
            </p>
          )}

          {method === "custom" && (
            <p className="text-xs text-zinc-600">
              Klik tombol <strong>&ldquo;Potong di sini&rdquo;</strong> pada
              thumbnail halaman di bawah untuk menandai batas pemisahan file.
              Saat ini terdapat{" "}
              <strong>{customBreakpoints.length} titik potong</strong>.
            </p>
          )}

          {/* Opsi Output */}
          <div className="mt-4 flex items-center gap-2.5 border-t border-zinc-100 pt-3">
            <input
              id="combine-output"
              type="checkbox"
              checked={combineIntoOne}
              onChange={(e) => {
                setCombineIntoOne(e.target.checked);
                setResults(null);
              }}
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            <label
              htmlFor="combine-output"
              className="text-xs font-medium text-zinc-700 cursor-pointer"
            >
              Gabungkan seluruh halaman terpilih menjadi satu file PDF tunggal
            </label>
          </div>
        </div>
      </section>

      {/* Grid Thumbnail Halaman Visual */}
      <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900">
            2. Preview Halaman & Seleksi Visual
          </h2>
          <span className="text-xs text-zinc-500">
            {method === "extract"
              ? "Klik halaman untuk memilih atau membatalkan ekstraksi"
              : method === "custom"
                ? "Tandai batas pemisahan setelah halaman tertentu"
                : "Label menunjukkan pembagian file hasil"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {pageNumbers.map((pageNum) => {
            const badge = pageGroupBadgeMap.get(pageNum);
            const isSelected =
              method === "extract"
                ? selectedPages.includes(pageNum)
                : Boolean(badge);
            const hasBreakAfter = customBreakpoints.includes(pageNum);

            return (
              <div key={pageNum} className="flex flex-col gap-1.5">
                <PdfThumbnail
                  file={pdfFile.file}
                  pageNumber={pageNum}
                  selected={isSelected}
                  badge={badge}
                  onClick={
                    method === "extract"
                      ? () => toggleExtractPage(pageNum)
                      : undefined
                  }
                />

                {method === "custom" && pageNum < pdfFile.pageCount && (
                  <button
                    type="button"
                    onClick={() => toggleBreakpoint(pageNum)}
                    className={`flex items-center justify-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      hasBreakAfter
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-dashed border-zinc-300 bg-zinc-50 text-zinc-600 hover:border-zinc-500"
                    }`}
                  >
                    <Scissors className="h-3 w-3" />
                    <span>
                      {hasBreakAfter ? "Batas Aktif" : `Potong stlh ${pageNum}`}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Preview Rencana Output & Ubah Nama File */}
      <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">
            3. Rencana File Output ({splitPlanResult.plans.length} file)
          </h2>
          <span className="text-xs text-zinc-500">
            Klik nama file untuk mengubahnya sebelum diproses
          </span>
        </div>

        {splitPlanResult.error ? (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{splitPlanResult.error}</span>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
            {splitPlanResult.plans.map((plan, idx) => (
              <div
                key={plan.id}
                className="flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-zinc-100 text-xs font-semibold text-zinc-700">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={customFileNames[plan.id] ?? plan.defaultName}
                    onChange={(e) => {
                      setCustomFileNames((prev) => ({
                        ...prev,
                        [plan.id]: e.target.value,
                      }));
                      setResults(null);
                    }}
                    className="w-full rounded border border-transparent bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-900 hover:border-zinc-300 focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-500 sm:shrink-0">
                  <Layers className="h-3.5 w-3.5" />
                  Halaman: {formatPagesToRangeString(plan.pages)} (
                  {plan.pages.length} hal.)
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tombol Eksekusi */}
        <div className="pt-2">
          <button
            type="button"
            disabled={
              isProcessing ||
              Boolean(splitPlanResult.error) ||
              splitPlanResult.plans.length === 0
            }
            onClick={() => void handleExecuteSplit()}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Scissors className="h-4 w-4" />
            <span>
              Proses Split PDF ({splitPlanResult.plans.length} File)
            </span>
          </button>
        </div>
      </section>

      {/* Indikator Proses & Error Worker */}
      {isProcessing && (
        <ProcessStatus
          progress={progress}
          statusText={statusText}
          onCancel={cancel}
        />
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">{error.title}</p>
          <p className="mt-1 text-red-800">{error.message}</p>
          <p className="mt-1 text-xs text-red-700">
            <strong>Saran:</strong> {error.actionHint}
          </p>
        </div>
      )}

      {/* Hasil & Unduhan */}
      {results && results.length > 0 && (
        <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Pemisahan Selesai ({results.length} File Siap Diunduh)
                </h3>
                <p className="text-xs text-zinc-600">
                  Seluruh file dibuat secara lokal di perangkat Anda.
                </p>
              </div>
            </div>

            {results.length > 1 && (
              <button
                type="button"
                disabled={zipping}
                onClick={() => void handleDownloadAllZip()}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
              >
                <Archive className="h-4 w-4" />
                <span>
                  {zipping ? "Membuat ZIP..." : "Unduh Semua dalam ZIP"}
                </span>
              </button>
            )}
          </div>

          <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
            {results.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-900">{file.name}</p>
                  <p className="text-xs text-zinc-500">
                    {formatBytes(file.buffer.byteLength)}
                    {file.pageCount ? ` • ${file.pageCount} halaman` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadBufferAsPdf(file.buffer, file.name)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh PDF</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}