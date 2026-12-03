"use client";

import { useMemo, useState } from "react";
import {
  FileText,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  EyeOff,
  Plus,
  Combine,
  Download,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { ValidatedPdfFile, WorkerResultFile } from "@/lib/pdf/types";
import { formatBytes, downloadBufferAsPdf } from "@/lib/pdf/validator";
import {
  formatPagesToRangeString,
  parseSinglePageSelection,
} from "@/lib/pdf/splitUtils";
import { usePdfWorker } from "@/lib/pdf/usePdfWorker";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { PdfThumbnail } from "@/components/shared/PdfThumbnail";
import { ProcessStatus } from "@/components/shared/ProcessStatus";
import type {
  MergeOrientationOption,
  MergePageSizeOption,
} from "@/workers/pdf.worker";

interface MergeItemState {
  meta: ValidatedPdfFile;
  rangeInput: string;
  selectedPages: number[];
  rangeError?: string;
  showThumbnails: boolean;
}

export function MergeTool() {
  const [items, setItems] = useState<MergeItemState[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [outputName, setOutputName] = useState("dokumen_gabungan.pdf");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [pageSize, setPageSize] = useState<MergePageSizeOption>("original");
  const [orientation, setOrientation] =
    useState<MergeOrientationOption>("original");

  const [resultFile, setResultFile] = useState<WorkerResultFile | null>(null);

  const { isProcessing, progress, statusText, error, clearError, runJob, cancel } =
    usePdfWorker();

  function handleAddFiles(newFiles: ValidatedPdfFile[]) {
    setResultFile(null);
    clearError();

    setItems((prev) => {
      const additions: MergeItemState[] = newFiles.map((file) => {
        const allPages = Array.from(
          { length: file.pageCount },
          (_, i) => i + 1
        );
        return {
          meta: file,
          rangeInput: file.pageCount === 1 ? "1" : `1-${file.pageCount}`,
          selectedPages: allPages,
          showThumbnails: false,
        };
      });
      return [...prev, ...additions];
    });
  }

  function moveItem(fromIndex: number, toIndex: number) {
    if (
      toIndex < 0 ||
      toIndex >= items.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    setResultFile(null);
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }

  function removeItem(id: string) {
    setResultFile(null);
    setItems((prev) => prev.filter((item) => item.meta.id !== id));
  }

  function toggleThumbnails(id: string) {
    setItems((prev) =>
      prev.map((item) =>
        item.meta.id === id
          ? { ...item, showThumbnails: !item.showThumbnails }
          : item
      )
    );
  }

  function handleRangeInputChange(id: string, value: string) {
    setResultFile(null);
    setItems((prev) =>
      prev.map((item) => {
        if (item.meta.id !== id) return item;

        if (!value.trim()) {
          return {
            ...item,
            rangeInput: value,
            selectedPages: [],
            rangeError: "Masukkan minimal satu halaman atau rentang.",
          };
        }

        const parsed = parseSinglePageSelection(value, item.meta.pageCount);
        if (parsed.error) {
          return {
            ...item,
            rangeInput: value,
            rangeError: parsed.error,
          };
        }

        if (parsed.pages.length === 0) {
          return {
            ...item,
            rangeInput: value,
            selectedPages: [],
            rangeError: "Pilih minimal satu halaman untuk digabungkan.",
          };
        }

        return {
          ...item,
          rangeInput: value,
          selectedPages: parsed.pages,
          rangeError: undefined,
        };
      })
    );
  }

  function toggleSinglePage(id: string, pageNumber: number) {
    setResultFile(null);
    setItems((prev) =>
      prev.map((item) => {
        if (item.meta.id !== id) return item;

        const exists = item.selectedPages.includes(pageNumber);
        const nextPages = exists
          ? item.selectedPages.filter((p) => p !== pageNumber)
          : [...item.selectedPages, pageNumber].sort((a, b) => a - b);

        return {
          ...item,
          selectedPages: nextPages,
          rangeInput: formatPagesToRangeString(nextPages),
          rangeError:
            nextPages.length === 0
              ? "Pilih minimal satu halaman untuk digabungkan."
              : undefined,
        };
      })
    );
  }

  function selectAllPages(id: string) {
    setResultFile(null);
    setItems((prev) =>
      prev.map((item) => {
        if (item.meta.id !== id) return item;
        const all = Array.from(
          { length: item.meta.pageCount },
          (_, i) => i + 1
        );
        return {
          ...item,
          selectedPages: all,
          rangeInput: all.length === 1 ? "1" : `1-${all.length}`,
          rangeError: undefined,
        };
      })
    );
  }

  const mergeSummary = useMemo(() => {
    const hasErrors = items.some(
      (item) => Boolean(item.rangeError) || item.selectedPages.length === 0
    );
    const totalPages = items.reduce(
      (sum, item) => sum + item.selectedPages.length,
      0
    );
    return {
      hasErrors,
      totalPages,
      canMerge: items.length >= 2 && !hasErrors && totalPages > 0,
    };
  }, [items]);

  async function handleExecuteMerge() {
    if (!mergeSummary.canMerge) return;
    setResultFile(null);

    const buffers = await Promise.all(
      items.map((item) => item.meta.file.arrayBuffer())
    );

    const documentsPayload = items.map((item, idx) => ({
      name: item.meta.name,
      buffer: buffers[idx],
      pages: item.selectedPages,
    }));

    const finalOutputName =
      outputName.trim() || "dokumen_gabungan.pdf";

    const jobResult = await runJob(
      "MERGE",
      {
        documents: documentsPayload,
        outputName: finalOutputName,
        pageSize,
        orientation,
      },
      buffers
    );

    if (jobResult && jobResult.files[0]) {
      setResultFile(jobResult.files[0]);
    }
  }

  if (items.length === 0) {
    return (
      <FileDropzone
        multiple={true}
        label="Pilih atau seret beberapa file PDF ke sini"
        helperText="Anda dapat memilih lebih dari satu file sekaligus dan mengatur urutannya setelah ini."
        onFilesValidated={handleAddFiles}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Daftar Kartu Dokumen */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              1. Daftar Dokumen & Urutan ({items.length} file)
            </h2>
            <p className="text-xs text-zinc-500">
              Seret kartu atau gunakan tombol panah untuk mengubah urutan
              penggabungan.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => {
            const pageNumbers = Array.from(
              { length: item.meta.pageCount },
              (_, i) => i + 1
            );

            return (
              <div
                key={item.meta.id}
                draggable
                onDragStart={() => setDraggedIndex(index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(index);
                }}
                onDragLeave={() => setDragOverIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedIndex !== null) {
                    moveItem(draggedIndex, index);
                  }
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                className={`rounded-xl border bg-white p-4 transition-all ${
                  dragOverIndex === index && draggedIndex !== index
                    ? "border-zinc-900 ring-2 ring-zinc-900/15"
                    : "border-zinc-200"
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  {/* Kiri: Handle, Nomor Urut, Info File */}
                  <div className="flex items-start gap-3">
                    <div
                      className="mt-1 hidden cursor-grab text-zinc-400 hover:text-zinc-700 sm:block"
                      title="Seret untuk mengubah urutan"
                    >
                      <GripVertical className="h-5 w-5" />
                    </div>

                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-xs font-semibold text-white">
                      {index + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-zinc-500" />
                        <p className="truncate text-sm font-semibold text-zinc-900">
                          {item.meta.name}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatBytes(item.meta.size)} • Total{" "}
                        {item.meta.pageCount} halaman •{" "}
                        <span className="font-medium text-zinc-700">
                          Dipilih: {item.selectedPages.length} hal.
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Kanan: Kontrol Urutan, Preview Thumbnail, Hapus */}
                  <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveItem(index, index - 1)}
                      title="Pindah ke atas"
                      className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      onClick={() => moveItem(index, index + 1)}
                      title="Pindah ke bawah"
                      className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleThumbnails(item.meta.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        item.showThumbnails
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {item.showThumbnails ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Tutup Preview</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Pilih Halaman</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.meta.id)}
                      title="Hapus dokumen"
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Input Rentang Halaman Cepat */}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
                  <label className="text-xs font-medium text-zinc-700">
                    Halaman yang digabung:
                  </label>
                  <input
                    type="text"
                    value={item.rangeInput}
                    onChange={(e) =>
                      handleRangeInputChange(item.meta.id, e.target.value)
                    }
                    placeholder={`1-${item.meta.pageCount}`}
                    className="w-44 rounded-md border border-zinc-300 px-2.5 py-1 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  />
                  {item.selectedPages.length < item.meta.pageCount && (
                    <button
                      type="button"
                      onClick={() => selectAllPages(item.meta.id)}
                      className="text-xs font-medium text-zinc-600 underline hover:text-zinc-900 cursor-pointer"
                    >
                      Pilih semua ({item.meta.pageCount})
                    </button>
                  )}
                  {item.rangeError && (
                    <span className="text-xs text-red-600">
                      {item.rangeError}
                    </span>
                  )}
                </div>

                {/* Grid Thumbnail Visual per Dokumen */}
                {item.showThumbnails && (
                  <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                    <div className="mb-2 flex items-center justify-between text-xs text-zinc-600">
                      <span>
                        Klik thumbnail untuk memilih atau membatalkan halaman
                        dari <strong>{item.meta.name}</strong>
                      </span>
                      <span>
                        {item.selectedPages.length}/{item.meta.pageCount}{" "}
                        terpilih
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                      {pageNumbers.map((pageNum) => {
                        const isSelected =
                          item.selectedPages.includes(pageNum);
                        return (
                          <PdfThumbnail
                            key={pageNum}
                            file={item.meta.file}
                            pageNumber={pageNum}
                            scale={0.3}
                            selected={isSelected}
                            badge={isSelected ? "Dipilih" : undefined}
                            onClick={() =>
                              toggleSinglePage(item.meta.id, pageNum)
                            }
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Tambah File PDF Lagi */}
        <div className="pt-1">
          <FileDropzone
            multiple={true}
            label="Tambah dokumen PDF lainnya"
            helperText="Seret file PDF tambahan ke sini untuk dimasukkan ke daftar penggabungan."
            onFilesValidated={handleAddFiles}
          />
        </div>
      </section>

      {/* Preview Urutan Akhir & Nama File Output */}
      <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900">
            2. Preview Urutan Akhir & Pengaturan Output
          </h2>
          <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-800">
            Total Akhir: {mergeSummary.totalPages} halaman
          </span>
        </div>

        {/* Visual Alur Urutan Gabungan */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
          {items.map((item, idx) => (
            <div key={item.meta.id} className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 font-medium text-zinc-800">
                <span className="text-zinc-400">#{idx + 1}</span>
                <span className="max-w-[160px] truncate">{item.meta.name}</span>
                <span className="text-zinc-500">
                  ({item.rangeInput || "0"} hal.)
                </span>
              </span>
              {idx < items.length - 1 && (
                <span className="font-semibold text-zinc-400">→</span>
              )}
            </div>
          ))}
        </div>

        {items.length < 2 && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Tambahkan minimal <strong>1 dokumen PDF lagi</strong> untuk
              melakukan penggabungan.
            </span>
          </div>
        )}

        {/* Nama File Hasil */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-800">
            Nama File Hasil
          </label>
          <input
            type="text"
            value={outputName}
            onChange={(e) => {
              setOutputName(e.target.value);
              setResultFile(null);
            }}
            placeholder="dokumen_gabungan.pdf"
            className="w-full max-w-md rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        {/* Progressive Disclosure: Advanced Options */}
        <div className="border-t border-zinc-100 pt-3">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900 cursor-pointer"
          >
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            <span>Advanced Settings (Ukuran & Orientasi Halaman)</span>
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-4 rounded-lg border border-zinc-200 bg-zinc-50/70 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-zinc-800">
                    Ukuran Halaman Output
                  </label>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(e.target.value as MergePageSizeOption);
                      setResultFile(null);
                    }}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  >
                    <option value="original">
                      Pertahankan Ukuran Halaman Asli
                    </option>
                    <option value="a4">Samakan ke A4 (210 × 297 mm)</option>
                    <option value="letter">
                      Samakan ke Letter (216 × 279 mm)
                    </option>
                  </select>
                  <p className="text-[11px] text-zinc-500">
                    Menyamakan ukuran halaman akan menyesuaikan skala konten
                    secara proporsional di tengah halaman.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-zinc-800">
                    Orientasi Halaman
                  </label>
                  <select
                    value={orientation}
                    onChange={(e) => {
                      setOrientation(
                        e.target.value as MergeOrientationOption
                      );
                      setResultFile(null);
                    }}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  >
                    <option value="original">
                      Pertahankan Orientasi Asli
                    </option>
                    <option value="portrait">Portrait (Tegak)</option>
                    <option value="landscape">Landscape (Mendatar)</option>
                  </select>
                  <p className="text-[11px] text-zinc-500">
                    Mengatur seluruh halaman menjadi tegak atau mendatar.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-md border border-zinc-200 bg-white p-3 text-[11px] text-zinc-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span>
                  <strong>Catatan Kompatibilitas:</strong> Bookmark/outline
                  daftar isi dan tautan navigasi antar-halaman dari dokumen
                  asal tidak dipertahankan saat halaman disalin ke dokumen
                  gabungan baru.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Tombol Eksekusi Merge */}
        <div className="pt-2">
          <button
            type="button"
            disabled={isProcessing || !mergeSummary.canMerge}
            onClick={() => void handleExecuteMerge()}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Combine className="h-4 w-4" />
            <span>
              Gabungkan {items.length} Dokumen ({mergeSummary.totalPages}{" "}
              Halaman)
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

      {/* Hasil Gabungan */}
      {resultFile && (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Penggabungan Selesai: {resultFile.name}
                </h3>
                <p className="text-xs text-zinc-600">
                  Ukuran: {formatBytes(resultFile.buffer.byteLength)} • Total{" "}
                  {resultFile.pageCount ?? mergeSummary.totalPages} halaman
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                downloadBufferAsPdf(resultFile.buffer, resultFile.name)
              }
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Unduh PDF Gabungan</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}