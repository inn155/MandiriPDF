"use client";

import { useMemo, useRef, useState } from "react";
import {
  FileText,
  Minimize2,
  Download,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Info,
} from "lucide-react";
import { ValidatedPdfFile, WorkerResultFile } from "@/lib/pdf/types";
import { formatBytes, downloadBufferAsPdf } from "@/lib/pdf/validator";
import { stripPdfExtension } from "@/lib/pdf/splitUtils";
import {
  COMPRESSION_PRESETS,
  READABILITY_BENCHMARKS,
  CompressionPresetId,
  CompressionSettings,
  CompressJobStats,
} from "@/lib/pdf/compressPresets";
import { usePdfWorker } from "@/lib/pdf/usePdfWorker";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { PdfThumbnail } from "@/components/shared/PdfThumbnail";
import { ProcessStatus } from "@/components/shared/ProcessStatus";

type TargetPresetOption = "none" | "1mb" | "500kb" | "200kb" | "custom";

export function CompressTool() {
  const settingsSectionRef = useRef<HTMLElement | null>(null);

  const [pdfFile, setPdfFile] = useState<ValidatedPdfFile | null>(null);
  const [selectedPreset, setSelectedPreset] =
    useState<CompressionPresetId>("recommended");
  const [settings, setSettings] = useState<CompressionSettings>(
    COMPRESSION_PRESETS[1].settings
  );
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Target File Size
  const [targetOption, setTargetOption] = useState<TargetPresetOption>("none");
  const [customTargetValue, setCustomTargetValue] = useState<number>(500);
  const [customTargetUnit, setCustomTargetUnit] = useState<"KB" | "MB">("KB");

  // Hasil Kompresi & Preview Before/After
  const [resultFile, setResultFile] = useState<WorkerResultFile | null>(null);
  const [compressedPreviewFile, setCompressedPreviewFile] =
    useState<File | null>(null);
  const [stats, setStats] = useState<CompressJobStats | null>(null);
  const [comparePage, setComparePage] = useState<number>(1);

  const { isProcessing, progress, statusText, error, clearError, runJob, cancel } =
    usePdfWorker();

  function handleFileSelected(files: ValidatedPdfFile[]) {
    const file = files[0];
    if (!file) return;

    setPdfFile(file);
    setResultFile(null);
    setCompressedPreviewFile(null);
    setStats(null);
    setComparePage(1);
    clearError();
  }

  function handleResetAll() {
    cancel();
    setPdfFile(null);
    setResultFile(null);
    setCompressedPreviewFile(null);
    setStats(null);
    setComparePage(1);
    clearError();
  }

  function handleSelectPreset(presetId: Exclude<CompressionPresetId, "custom">) {
    const found = COMPRESSION_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPreset(presetId);
    setSettings({ ...found.settings });
    setResultFile(null);
    setStats(null);
  }

  function updateCustomSetting<K extends keyof CompressionSettings>(
    key: K,
    value: CompressionSettings[K]
  ) {
    setSelectedPreset("custom");
    setSettings((prev) => ({ ...prev, [key]: value }));
    setResultFile(null);
    setStats(null);
  }

  const targetSizeBytes = useMemo<number | null>(() => {
    if (targetOption === "none") return null;
    if (targetOption === "1mb") return 1024 * 1024;
    if (targetOption === "500kb") return 500 * 1024;
    if (targetOption === "200kb") return 200 * 1024;
    const numeric = Number(customTargetValue);
    if (!numeric || numeric <= 0) return null;
    return customTargetUnit === "MB"
      ? Math.round(numeric * 1024 * 1024)
      : Math.round(numeric * 1024);
  }, [targetOption, customTargetValue, customTargetUnit]);

  async function handleExecuteCompress() {
    if (!pdfFile) return;
    setResultFile(null);
    setCompressedPreviewFile(null);
    setStats(null);

    const buffer = await pdfFile.file.arrayBuffer();
    const baseName = stripPdfExtension(pdfFile.name) || "dokumen";
    const outputName = `${baseName}_compressed.pdf`;

    const jobResult = await runJob(
      "COMPRESS",
      {
        buffer,
        outputName,
        settings,
        targetSizeBytes,
      },
      [buffer]
    );

    if (jobResult && jobResult.files[0]) {
      const out = jobResult.files[0];
      setResultFile(out);
      setStats((jobResult.meta as unknown as CompressJobStats) ?? null);
      setComparePage(1);

      // Buat objek File sementara di memori untuk preview halaman sesudah kompresi
      const previewBlobFile = new File([out.buffer], out.name, {
        type: "application/pdf",
      });
      setCompressedPreviewFile(previewBlobFile);
    }
  }

  function handleChangeSettingsScroll() {
    settingsSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  if (!pdfFile) {
    return (
      <FileDropzone
        multiple={false}
        label="Pilih atau seret file PDF yang ingin dikompres"
        helperText="Teks dan grafik vektor tetap tajam. Hanya gambar di dalam PDF yang dioptimalkan."
        onFilesValidated={handleFileSelected}
      />
    );
  }

  const reductionBytes = stats
    ? stats.originalSize - stats.compressedSize
    : 0;
  const reductionPercent =
    stats && stats.originalSize > 0
      ? (reductionBytes / stats.originalSize) * 100
      : 0;
  const isLargerOrUnchanged = stats ? reductionBytes <= 0 : false;

  return (
    <div className="space-y-6">
      {/* Info Dokumen + Preview Halaman Pertama */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="w-16 shrink-0">
            <PdfThumbnail file={pdfFile.file} pageNumber={1} scale={0.25} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-zinc-500" />
              <p className="truncate text-sm font-semibold text-zinc-900">
                {pdfFile.name}
              </p>
            </div>
            <p className="mt-1 text-xs text-zinc-600">
              Ukuran Asli:{" "}
              <strong className="text-zinc-900">
                {formatBytes(pdfFile.size)}
              </strong>{" "}
              • {pdfFile.pageCount} halaman
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Mode kompresi mempertahankan teks yang dapat diseleksi dan elemen
              vektor.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 sm:self-center cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Ganti File</span>
        </button>
      </section>

      {pdfFile.warning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {pdfFile.warning}
        </div>
      )}

      {/* Pengaturan Kompresi */}
      <section
        ref={settingsSectionRef}
        className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5"
      >
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            1. Pilih Tingkat Kompresi
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pilih profil yang paling sesuai dengan kebutuhan dokumen Anda.
          </p>
        </div>

        {/* 5 Preset Kompresi */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {COMPRESSION_PRESETS.map((preset) => {
            const active = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-zinc-50/50 text-zinc-800 hover:border-zinc-400 hover:bg-white"
                }`}
              >
                <div>
                  <span className="block text-xs font-semibold">
                    {preset.name}
                  </span>
                  <span
                    className={`mt-0.5 block text-[11px] font-medium ${
                      active ? "text-zinc-300" : "text-zinc-600"
                    }`}
                  >
                    {preset.tagline}
                  </span>
                </div>
                <p
                  className={`mt-2 text-[11px] leading-snug ${
                    active ? "text-zinc-300" : "text-zinc-500"
                  }`}
                >
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Target File Size */}
        <div className="space-y-2.5 border-t border-zinc-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-zinc-900">
              Target Ukuran File (Opsional — Tanpa Batas Iterasi)
            </label>
            <span className="text-[11px] text-zinc-500">
              Optimal keterbacaan: Quality ≥ 45% & Resolusi ≥ 110 DPI
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "none", label: "Tanpa Target (Sesuai Preset)" },
                { id: "1mb", label: "1 MB" },
                { id: "500kb", label: "500 KB" },
                { id: "200kb", label: "200 KB" },
                { id: "custom", label: "Custom Size" },
              ] as { id: TargetPresetOption; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTargetOption(opt.id);
                  setResultFile(null);
                  setStats(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  targetOption === opt.id
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {targetOption === "custom" && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={10}
                max={100000}
                value={customTargetValue}
                onChange={(e) => {
                  setCustomTargetValue(Number(e.target.value));
                  setResultFile(null);
                  setStats(null);
                }}
                className="w-28 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
              <select
                value={customTargetUnit}
                onChange={(e) => {
                  setCustomTargetUnit(e.target.value as "KB" | "MB");
                  setResultFile(null);
                  setStats(null);
                }}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                <option value="KB">KB</option>
                <option value="MB">MB</option>
              </select>
            </div>
          )}
        </div>

        {/* Progressive Disclosure: Advanced Settings */}
        <div className="border-t border-zinc-100 pt-3">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Advanced Settings{" "}
              {selectedPreset === "custom" ? "(Custom Aktif)" : ""}
            </span>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-4 grid gap-5 rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 sm:grid-cols-2">
              {/* Image Quality */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-800">
                    Image Quality
                  </label>
                  <span className="rounded bg-white px-2 py-0.5 text-xs font-semibold text-zinc-900 border border-zinc-200">
                    {Math.round(settings.imageQuality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  step={1}
                  value={Math.round(settings.imageQuality * 100)}
                  onChange={(e) =>
                    updateCustomSetting(
                      "imageQuality",
                      Number(e.target.value) / 100
                    )
                  }
                  className="w-full accent-zinc-900 cursor-pointer"
                />
                <p className="text-[11px] text-zinc-500">
                  Semakin rendah persentase kualitas gambar, semakin kecil
                  ukuran file, tetapi detail visual dapat berkurang.
                </p>
                {settings.imageQuality <
                  READABILITY_BENCHMARKS.OPTIMAL_MIN_QUALITY && (
                  <p className="text-[11px] font-medium text-amber-700">
                    Peringatan: Kualitas di bawah{" "}
                    {Math.round(
                      READABILITY_BENCHMARKS.OPTIMAL_MIN_QUALITY * 100
                    )}
                    % berisiko membuat teks pada gambar sulit dibaca.
                  </p>
                )}
              </div>

              {/* Image Downsampling / Resolution */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-800">
                  Image Downsampling (Batas Resolusi)
                </label>
                <select
                  value={settings.maxDpi === null ? "original" : String(settings.maxDpi)}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateCustomSetting(
                      "maxDpi",
                      val === "original" ? null : Number(val)
                    );
                  }}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  <option value="original">
                    Pertahankan Resolusi Asli (Tanpa Downsampling)
                  </option>
                  <option value="300">300 DPI (Kualitas Cetak Tinggi)</option>
                  <option value="150">150 DPI (Standar Dokumen Digital)</option>
                  <option value="110">110 DPI (Hemat Ruang)</option>
                  <option value="72">72 DPI (Resolusi Layar Minimum)</option>
                </select>
                <p className="text-[11px] text-zinc-500">
                  Mengecilkan dimensi piksel gambar besar yang melebihi batas
                  kerapatan titik per inci (DPI) halaman.
                </p>
              </div>

              {/* Grayscale */}
              <div className="flex items-start gap-2.5">
                <input
                  id="opt-grayscale"
                  type="checkbox"
                  checked={settings.grayscale}
                  onChange={(e) =>
                    updateCustomSetting("grayscale", e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                />
                <label
                  htmlFor="opt-grayscale"
                  className="text-xs cursor-pointer"
                >
                  <span className="font-medium text-zinc-800">
                    Grayscale (Hitam-Putih)
                  </span>
                  <span className="mt-0.5 block text-[11px] text-zinc-500">
                    Mengubah gambar berwarna menjadi skala abu-abu untuk
                    mengurangi ukuran data gambar.
                  </span>
                </label>
              </div>

              {/* Remove Metadata */}
              <div className="flex items-start gap-2.5">
                <input
                  id="opt-metadata"
                  type="checkbox"
                  checked={settings.removeMetadata}
                  onChange={(e) =>
                    updateCustomSetting("removeMetadata", e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                />
                <label
                  htmlFor="opt-metadata"
                  className="text-xs cursor-pointer"
                >
                  <span className="font-medium text-zinc-800">
                    Remove Metadata
                  </span>
                  <span className="mt-0.5 block text-[11px] text-zinc-500">
                    Menghapus informasi penulis, judul, aplikasi pembuat, dan
                    metadata XMP dari dokumen.
                  </span>
                </label>
              </div>

              {/* PDF Structure Optimization */}
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <input
                  id="opt-structure"
                  type="checkbox"
                  checked={settings.optimizeStructure}
                  onChange={(e) =>
                    updateCustomSetting("optimizeStructure", e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                />
                <label
                  htmlFor="opt-structure"
                  className="text-xs cursor-pointer"
                >
                  <span className="font-medium text-zinc-800">
                    PDF Structure Optimization (Object Streams)
                  </span>
                  <span className="mt-0.5 block text-[11px] text-zinc-500">
                    Memadatkan tabel referensi objek internal PDF ke dalam
                    stream terkompresi.
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Tombol Proses Utama */}
        <div className="pt-2">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => void handleExecuteCompress()}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Minimize2 className="h-4 w-4" />
            <span>Compress PDF Sekarang</span>
          </button>
        </div>
      </section>

      {/* Progress & Error */}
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

      {/* Hasil Kompresi & Perbandingan Before vs After */}
      {resultFile && stats && (
        <section className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
          {/* Peringatan jika hasil tidak lebih kecil atau target tidak tercapai */}
          {isLargerOrUnchanged ? (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Ukuran File Tidak Berkurang Signifikan
                </p>
                <p>
                  Hasil pemrosesan ({formatBytes(stats.compressedSize)}) tidak
                  lebih kecil dari file asli ({formatBytes(stats.originalSize)}
                  ). Hal ini umum terjadi jika PDF sudah terkompresi optimal
                  sebelumnya atau hanya berisi teks/vektor tanpa gambar besar
                  ({stats.imagesOptimized} dari {stats.imagesFound} gambar
                  dioptimalkan).
                </p>
                <p>
                  <strong>Saran:</strong> Anda dapat tetap menggunakan file
                  asli, atau mencoba preset{" "}
                  <strong>Maximum Compression</strong>.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-emerald-700">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-semibold text-zinc-900">
                Kompresi Selesai — Hemat {formatBytes(reductionBytes)} (
                {reductionPercent.toFixed(1)}%)
              </h3>
            </div>
          )}

          {stats.targetSizeBytes && !stats.targetReached && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Target Ukuran {formatBytes(stats.targetSizeBytes)} Melebihi
                  Batas Fisik Dokumen
                </p>
                <p>
                  Mesin telah menekan gambar hingga batas ekstrem (Quality{" "}
                  {Math.round(stats.appliedQuality * 100)}%
                  {stats.appliedDpi ? `, ${stats.appliedDpi} DPI` : ""}) dan
                  mencapai ukuran minimum{" "}
                  <strong>{formatBytes(stats.compressedSize)}</strong>. Sisa
                  ukuran berasal dari teks, font tertanam, dan struktur vektor
                  yang dipertahankan agar dokumen tidak rusak.
                </p>
              </div>
            </div>
          )}

          {stats.belowOptimalReadability && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Peringatan Keterbacaan Visual (Quality{" "}
                  {Math.round(stats.appliedQuality * 100)}%
                  {stats.appliedDpi ? `, ${stats.appliedDpi} DPI` : ""})
                </p>
                <p>
                  Untuk mencapai ukuran yang diminta, kompresi diturunkan di
                  bawah standar optimal (<strong>Quality ≥ 45%</strong> dan{" "}
                  <strong>Resolusi ≥ 110–150 DPI</strong>). Periksa preview
                  halaman di bawah untuk memastikan tulisan kecil masih terbaca
                  jelas.
                </p>
              </div>
            </div>
          )}

          {/* Statistik Perbandingan */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <span className="block text-[11px] text-zinc-500">
                Original Size
              </span>
              <span className="mt-0.5 block text-sm font-semibold text-zinc-900">
                {formatBytes(stats.originalSize)}
              </span>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <span className="block text-[11px] text-zinc-500">
                Compressed Size
              </span>
              <span className="mt-0.5 block text-sm font-semibold text-zinc-900">
                {formatBytes(stats.compressedSize)}
              </span>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <span className="block text-[11px] text-zinc-500">
                Size Reduction
              </span>
              <span className="mt-0.5 block text-sm font-semibold text-emerald-700">
                {reductionBytes > 0
                  ? `-${formatBytes(reductionBytes)}`
                  : "0 B"}
              </span>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <span className="block text-[11px] text-zinc-500">
                Compression Ratio
              </span>
              <span className="mt-0.5 block text-sm font-semibold text-emerald-700">
                {reductionPercent > 0
                  ? `${reductionPercent.toFixed(1)}%`
                  : "0%"}
              </span>
            </div>
          </div>

          <p className="text-xs text-zinc-500">
            Detail engine: <strong>{stats.imagesOptimized}</strong> dari{" "}
            <strong>{stats.imagesFound}</strong> objek gambar dioptimalkan
            (Kualitas akhir: {Math.round(stats.appliedQuality * 100)}%
            {stats.appliedDpi ? `, Batas ${stats.appliedDpi} DPI` : ""}).
          </p>

          {/* Preview Visual Sebelum vs Sesudah */}
          {compressedPreviewFile && (
            <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-800">
                  Perbandingan Visual Halaman (Sebelum vs Sesudah)
                </span>

                {pdfFile.pageCount > 1 && (
                  <div className="flex items-center gap-2 text-xs">
                    <label
                      htmlFor="compare-page-select"
                      className="text-zinc-600"
                    >
                      Halaman:
                    </label>
                    <select
                      id="compare-page-select"
                      value={comparePage}
                      onChange={(e) => setComparePage(Number(e.target.value))}
                      className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs text-zinc-900"
                    >
                      {Array.from(
                        { length: pdfFile.pageCount },
                        (_, i) => i + 1
                      ).map((p) => (
                        <option key={p} value={p}>
                          Halaman {p} dari {pdfFile.pageCount}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-700">
                      Sebelum (Original)
                    </span>
                    <span className="text-zinc-500">
                      {formatBytes(stats.originalSize)}
                    </span>
                  </div>
                  <div className="mx-auto max-w-[240px]">
                    <PdfThumbnail
                      file={pdfFile.file}
                      pageNumber={comparePage}
                      scale={0.6}
                      badge="Asli"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-700">
                      Sesudah (Compressed)
                    </span>
                    <span className="font-medium text-emerald-700">
                      {formatBytes(stats.compressedSize)}
                    </span>
                  </div>
                  <div className="mx-auto max-w-[240px]">
                    <PdfThumbnail
                      file={compressedPreviewFile}
                      pageNumber={comparePage}
                      scale={0.6}
                      badge="Hasil"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tombol Aksi Hasil */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                downloadBufferAsPdf(resultFile.buffer, resultFile.name)
              }
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Download Compressed PDF</span>
            </button>

            <button
              type="button"
              onClick={handleChangeSettingsScroll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Change Settings</span>
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>Compress Again</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}