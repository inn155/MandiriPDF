"use client";

import { useRef, useState } from "react";
import { Upload, AlertCircle, Loader2 } from "lucide-react";
import { validatePdfFile } from "@/lib/pdf/validator";
import { PdfValidationError, ValidatedPdfFile } from "@/lib/pdf/types";

interface FileDropzoneProps {
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  helperText?: string;
  onFilesValidated: (files: ValidatedPdfFile[]) => void;
}

export function FileDropzone({
  multiple = false,
  disabled = false,
  label = "Pilih atau seret file PDF ke sini",
  helperText = "PDF diproses di browser. Durasi bergantung pada ukuran file dan perangkat.",
  onFilesValidated,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [validating, setValidating] = useState(false);
  const [errors, setErrors] = useState<PdfValidationError[]>([]);

  async function handleFileList(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || disabled) return;

    setValidating(true);
    setErrors([]);

    const selected = multiple ? Array.from(fileList) : [fileList[0]];
    const validFiles: ValidatedPdfFile[] = [];
    const validationErrors: PdfValidationError[] = [];

    for (const file of selected) {
      const result = await validatePdfFile(file);
      if (result.ok) {
        validFiles.push(result.data);
      } else {
        validationErrors.push(result.error);
      }
    }

    setValidating(false);
    setErrors(validationErrors);

    if (validFiles.length > 0) {
      onFilesValidated(validFiles);
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && !validating && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled && !validating) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFileList(e.dataTransfer.files);
        }}
        className={`flex min-h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed bg-card px-5 py-10 text-center shadow-sm transition-all duration-200 sm:px-8 ${
          disabled
            ? "cursor-not-allowed border-zinc-200 bg-zinc-100/60 opacity-60"
            : dragging
              ? "cursor-pointer border-zinc-900 bg-zinc-100"
              : "cursor-pointer border-zinc-300 hover:border-primary/50 hover:bg-muted/50 hover:shadow-md"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple={multiple}
          disabled={disabled || validating}
          onChange={(e) => void handleFileList(e.target.files)}
          className="hidden"
        />

        {validating ? (
          <div role="status" aria-live="polite">
            <Loader2
              className="mx-auto h-8 w-8 animate-spin text-primary"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-zinc-900">
              Memeriksa file PDF...
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Waktu pemeriksaan dapat berbeda menurut ukuran file dan kemampuan
              perangkat.
            </p>
          </div>
        ) : (
          <>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-800">
              <Upload className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-zinc-900">{label}</p>
            <p className="mt-1 text-xs text-zinc-500">{helperText}</p>
            <span className="mt-4 inline-block rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800">
              {multiple ? "Pilih Beberapa PDF" : "Pilih File PDF"}
            </span>
          </>
        )}
      </div>

      {errors.length > 0 && (
        <div className="space-y-2">
          {errors.map((err, idx) => (
            <div
              key={`${err.code}-${idx}`}
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div className="space-y-1">
                  <p className="font-semibold">{err.title}</p>
                  <p className="text-red-800">{err.message}</p>
                  <p className="text-xs text-red-700">
                    <strong>Saran:</strong> {err.actionHint}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
