"use client";

import { useEffect, useRef, useState } from "react";
import { renderPageToDataUrl } from "@/lib/pdf/renderer";

interface PdfThumbnailProps {
  file: File;
  pageNumber: number; // 1-based
  scale?: number;
  selected?: boolean;
  badge?: string;
  onClick?: () => void;
}

export function PdfThumbnail({
  file,
  pageNumber,
  scale = 0.35,
  selected = false,
  badge,
  onClick,
}: PdfThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    let cancelled = false;

    renderPageToDataUrl(file, pageNumber, scale)
      .then((url) => {
        if (!cancelled) setImgSrc(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [inView, file, pageNumber, scale]);

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`group relative flex min-w-0 flex-col items-center rounded-xl border bg-card p-2 text-left shadow-sm transition-all duration-200 ${
        onClick ? "cursor-pointer" : ""
      } ${
        selected
          ? "border-zinc-900 bg-zinc-900/5 ring-2 ring-zinc-900/20"
          : "border-zinc-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
      }`}
    >
      <div
        ref={containerRef}
        className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded bg-zinc-100"
      >
        {imgSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgSrc}
            alt={`Halaman ${pageNumber}`}
            className="h-full w-full object-contain"
          />
        ) : failed ? (
          <span className="px-2 text-center text-[11px] text-zinc-400">
            Pratinjau gagal
          </span>
        ) : (
          <div className="h-full w-full animate-pulse bg-zinc-100" />
        )}

        {badge && (
          <span className="absolute top-1.5 right-1.5 rounded bg-zinc-900/85 px-1.5 py-0.5 text-[10px] font-medium text-white">
            {badge}
          </span>
        )}
      </div>

      <span className="mt-1.5 text-xs font-medium text-zinc-700">
        Hal. {pageNumber}
      </span>
    </Wrapper>
  );
}
