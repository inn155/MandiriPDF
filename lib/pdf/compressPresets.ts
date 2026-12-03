export type CompressionPresetId =
  | "maximum"
  | "recommended"
  | "high_quality"
  | "web"
  | "print"
  | "custom";

export interface CompressionSettings {
  imageQuality: number; // 0.05 - 0.95
  maxDpi: number | null; // null = pertahankan resolusi asli
  grayscale: boolean;
  removeMetadata: boolean;
  optimizeStructure: boolean;
}

export interface CompressionPreset {
  id: Exclude<CompressionPresetId, "custom">;
  name: string;
  tagline: string;
  description: string;
  settings: CompressionSettings;
}

// Acuan ambang batas agar dokumen tetap nyaman dibaca
export const READABILITY_BENCHMARKS = {
  OPTIMAL_MIN_QUALITY: 0.45, // 45%
  OPTIMAL_MIN_DPI: 110, // 110 DPI
  EXTREME_MIN_QUALITY: 0.05, // 5%
  EXTREME_MIN_DPI: 36, // 36 DPI
} as const;

export const COMPRESSION_PRESETS: CompressionPreset[] = [
  {
    id: "maximum",
    name: "Maximum Compression",
    tagline: "Ukuran sekecil mungkin",
    description:
      "Menurunkan kualitas (45%) dan resolusi gambar (110 DPI) hingga batas aman keterbacaan dokumen.",
    settings: {
      imageQuality: 0.45,
      maxDpi: 110,
      grayscale: false,
      removeMetadata: true,
      optimizeStructure: true,
    },
  },
  {
    id: "recommended",
    name: "Recommended",
    tagline: "Keseimbangan ukuran & kualitas",
    description:
      "Kombinasi optimal untuk dokumen kerja, laporan, dan tugas kuliah dengan gambar yang tetap tajam dibaca.",
    settings: {
      imageQuality: 0.68,
      maxDpi: 150,
      grayscale: false,
      removeMetadata: true,
      optimizeStructure: true,
    },
  },
  {
    id: "high_quality",
    name: "High Quality",
    tagline: "Mempertahankan detail visual",
    description:
      "Kompresi ringan dengan menjaga resolusi asli gambar agar detail foto dan ilustrasi tetap tinggi.",
    settings: {
      imageQuality: 0.85,
      maxDpi: null,
      grayscale: false,
      removeMetadata: false,
      optimizeStructure: true,
    },
  },
  {
    id: "web",
    name: "Web Optimized",
    tagline: "Optimal untuk digital & email",
    description:
      "Menyesuaikan gambar ke standar tampilan layar (130 DPI) dan membersihkan metadata agar cepat dibagikan.",
    settings: {
      imageQuality: 0.62,
      maxDpi: 130,
      grayscale: false,
      removeMetadata: true,
      optimizeStructure: true,
    },
  },
  {
    id: "print",
    name: "Print Quality",
    tagline: "Siap cetak resolusi tinggi",
    description:
      "Menjaga batas resolusi 300 DPI dan kualitas gambar tinggi agar hasil cetak tidak pecah.",
    settings: {
      imageQuality: 0.9,
      maxDpi: 300,
      grayscale: false,
      removeMetadata: false,
      optimizeStructure: true,
    },
  },
];

export interface CompressWorkerPayload {
  buffer: ArrayBuffer;
  outputName: string;
  settings: CompressionSettings;
  targetSizeBytes: number | null;
}

export interface CompressJobStats {
  originalSize: number;
  compressedSize: number;
  imagesFound: number;
  imagesOptimized: number;
  targetSizeBytes: number | null;
  targetReached: boolean;
  hitStructuralFloor: boolean;
  belowOptimalReadability: boolean;
  iterationsUsed: number;
  appliedQuality: number;
  appliedDpi: number | null;
}