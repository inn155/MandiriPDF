export type ToolType = "compress" | "merge" | "split";

export interface ValidatedPdfFile {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number;
  warning?: string;
}

export interface PdfValidationError {
  code:
    | "INVALID_TYPE"
    | "CORRUPTED_HEADER"
    | "ENCRYPTED_PDF"
    | "FILE_TOO_LARGE"
    | "EMPTY_PDF"
    | "PARSE_FAILED";
  title: string;
  message: string;
  actionHint: string;
}

export interface WorkerProgressMessage {
  type: "PROGRESS";
  jobId: string;
  progress: number | null; // null jika progres tidak dapat dihitung pasti
  statusText: string;
}

export interface WorkerResultFile {
  name: string;
  buffer: ArrayBuffer;
  pageCount?: number;
}

export interface WorkerSuccessMessage {
  type: "SUCCESS";
  jobId: string;
  files: WorkerResultFile[];
  meta?: Record<string, unknown>;
}

export interface WorkerErrorMessage {
  type: "ERROR";
  jobId: string;
  title: string;
  message: string;
  actionHint: string;
}

export type WorkerResponseMessage =
  | WorkerProgressMessage
  | WorkerSuccessMessage
  | WorkerErrorMessage;

export interface WorkerRequestMessage {
  type: "SPLIT" | "MERGE" | "COMPRESS";
  jobId: string;
  payload: unknown;
}