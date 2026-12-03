export type SplitMethod =
  | "range"
  | "every_n"
  | "extract"
  | "half"
  | "custom";

export interface SplitOutputPlan {
  id: string;
  defaultName: string;
  pages: number[]; // 1-based page numbers
}

export function stripPdfExtension(filename: string): string {
  return filename.replace(/\.pdf$/i, "");
}

/**
 * Mengurai string seperti "1-3, 5, 7-9" menjadi daftar halaman unik terurut (1-based).
 */
export function parseSinglePageSelection(
  input: string,
  totalPages: number
): { pages: number[]; error?: string } {
  const cleaned = input.trim();
  if (!cleaned) {
    return { pages: [] };
  }

  const parts = cleaned
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const pageSet = new Set<number>();

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > totalPages) {
        return {
          pages: [],
          error: `Halaman ${page} di luar rentang dokumen (1–${totalPages}).`,
        };
      }
      pageSet.add(page);
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(part)) {
      const match = part.match(/^(\d+)\s*-\s*(\d+)$/);
      const start = Number(match![1]);
      const end = Number(match![2]);
      if (start < 1 || end > totalPages || start > end) {
        return {
          pages: [],
          error: `Rentang "${part}" tidak valid untuk dokumen ${totalPages} halaman.`,
        };
      }
      for (let p = start; p <= end; p++) {
        pageSet.add(p);
      }
    } else {
      return {
        pages: [],
        error: `Format "${part}" tidak dikenali. Gunakan format seperti: 1, 3, 5-8`,
      };
    }
  }

  return { pages: Array.from(pageSet).sort((a, b) => a - b) };
}

/**
 * Mengubah daftar halaman [1, 2, 3, 5, 7, 8] menjadi ringkasan string "1-3, 5, 7-8".
 */
export function formatPagesToRangeString(pages: number[]): string {
  if (pages.length === 0) return "";
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  const ranges: string[] = [];

  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i <= sorted.length; i++) {
    const curr = sorted[i];
    if (curr === prev + 1) {
      prev = curr;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = curr;
      prev = curr;
    }
  }

  return ranges.join(", ");
}

/**
 * Mengurai rentang terpisah seperti "1-3, 4-6, 7-10" menjadi grup terpisah.
 */
export function parseGroupedRanges(
  input: string,
  totalPages: number
): { groups: number[][]; error?: string } {
  const cleaned = input.trim();
  if (!cleaned) {
    return {
      groups: [],
      error: "Masukkan minimal satu rentang halaman (contoh: 1-3, 4-6).",
    };
  }

  const tokens = cleaned
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const groups: number[][] = [];

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const page = Number(token);
      if (page < 1 || page > totalPages) {
        return {
          groups: [],
          error: `Halaman ${page} di luar rentang dokumen (1–${totalPages}).`,
        };
      }
      groups.push([page]);
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(token)) {
      const match = token.match(/^(\d+)\s*-\s*(\d+)$/);
      const start = Number(match![1]);
      const end = Number(match![2]);
      if (start < 1 || end > totalPages || start > end) {
        return {
          groups: [],
          error: `Rentang "${token}" tidak valid (dokumen memiliki ${totalPages} halaman).`,
        };
      }
      const group: number[] = [];
      for (let p = start; p <= end; p++) group.push(p);
      groups.push(group);
    } else {
      return {
        groups: [],
        error: `Format "${token}" tidak valid. Gunakan angka atau rentang dengan tanda hubung (contoh: 1-4).`,
      };
    }
  }

  return { groups };
}

export interface ComputeSplitOptions {
  baseName: string;
  totalPages: number;
  method: SplitMethod;
  rangeInput: string;
  everyN: number;
  selectedPages: number[];
  customBreakpoints: number[]; // Halaman tempat pemotongan terjadi setelahnya (mis. [2, 5])
  combineOutputIntoOne: boolean;
}

export function computeSplitPlans(options: ComputeSplitOptions): {
  plans: SplitOutputPlan[];
  error?: string;
} {
  const {
    baseName,
    totalPages,
    method,
    rangeInput,
    everyN,
    selectedPages,
    customBreakpoints,
    combineOutputIntoOne,
  } = options;

  const safeBase = stripPdfExtension(baseName) || "dokumen";
  let rawGroups: number[][] = [];

  if (method === "range") {
    const parsed = parseGroupedRanges(rangeInput, totalPages);
    if (parsed.error) return { plans: [], error: parsed.error };
    rawGroups = parsed.groups;
  } else if (method === "every_n") {
    const step = Math.floor(everyN);
    if (!step || step < 1) {
      return {
        plans: [],
        error: "Jumlah halaman per bagian minimal harus 1.",
      };
    }
    if (step >= totalPages) {
      return {
        plans: [],
        error: `Nilai ${step} sama atau lebih besar dari total halaman (${totalPages}). Pilih angka lebih kecil.`,
      };
    }
    for (let start = 1; start <= totalPages; start += step) {
      const group: number[] = [];
      for (let p = start; p < start + step && p <= totalPages; p++) {
        group.push(p);
      }
      rawGroups.push(group);
    }
  } else if (method === "extract") {
    if (selectedPages.length === 0) {
      return {
        plans: [],
        error: "Pilih minimal satu halaman yang ingin diekstrak.",
      };
    }
    const sorted = Array.from(new Set(selectedPages)).sort((a, b) => a - b);
    rawGroups = combineOutputIntoOne ? [sorted] : sorted.map((p) => [p]);
  } else if (method === "half") {
    if (totalPages < 2) {
      return {
        plans: [],
        error:
          "Dokumen hanya memiliki 1 halaman sehingga tidak dapat dibagi dua.",
      };
    }
    const mid = Math.ceil(totalPages / 2);
    const firstHalf: number[] = [];
    const secondHalf: number[] = [];
    for (let p = 1; p <= mid; p++) firstHalf.push(p);
    for (let p = mid + 1; p <= totalPages; p++) secondHalf.push(p);
    rawGroups = [firstHalf, secondHalf];
  } else if (method === "custom") {
    const validBreaks = Array.from(new Set(customBreakpoints))
      .filter((b) => b >= 1 && b < totalPages)
      .sort((a, b) => a - b);

    if (validBreaks.length === 0) {
      return {
        plans: [],
        error:
          "Tentukan minimal satu batas pemisahan di antara halaman pada tampilan visual.",
      };
    }

    let start = 1;
    for (const bp of validBreaks) {
      const group: number[] = [];
      for (let p = start; p <= bp; p++) group.push(p);
      rawGroups.push(group);
      start = bp + 1;
    }
    const lastGroup: number[] = [];
    for (let p = start; p <= totalPages; p++) lastGroup.push(p);
    rawGroups.push(lastGroup);
  }

  if (combineOutputIntoOne && method !== "extract" && rawGroups.length > 0) {
    const mergedPages = rawGroups.flat();
    return {
      plans: [
        {
          id: "plan-0",
          defaultName: `${safeBase}_gabungan.pdf`,
          pages: mergedPages,
        },
      ],
    };
  }

  const plans: SplitOutputPlan[] = rawGroups.map((pages, index) => {
    const rangeLabel =
      pages.length === 1
        ? `hal_${pages[0]}`
        : `hal_${pages[0]}-${pages[pages.length - 1]}`;
    return {
      id: `plan-${index}`,
      defaultName: `${safeBase}_bagian_${index + 1}_${rangeLabel}.pdf`,
      pages,
    };
  });

  return { plans };
}