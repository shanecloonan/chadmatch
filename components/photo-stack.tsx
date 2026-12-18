"use client";

import { useEffect, useState } from "react";
import { Portrait } from "@/components/portrait";

export function PhotoStack({
  avatarPath,
  extraPaths,
  alt,
  className = "",
}: {
  avatarPath: string | null | undefined;
  extraPaths?: string[] | null;
  alt: string;
  className?: string;
}) {
  const extras = (extraPaths ?? []).filter(Boolean).slice(0, 3);
  const slides = [avatarPath ?? "", ...extras];
  const slideKey = slides.join("|");
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [slideKey]);
  const current = Math.min(index, slides.length - 1);
  const many = extras.length > 0;

  function go(next: number) {
    setIndex(Math.max(0, Math.min(slides.length - 1, next)));
  }

  return (
    <div className={`relative overflow-hidden bg-blush ${className}`}>
      <Portrait path={slides[current] || null} alt={alt} className="h-full w-full" />
      {many ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex gap-1">
          {slides.map((_, slide) => (
            <span key={slide} className={`h-1 flex-1 rounded-full ${slide === current ? "bg-white" : "bg-white/40"}`} />
          ))}
        </div>
      ) : null}
      {current === 0 ? (
        <span className={`pointer-events-none absolute left-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-ink ${many ? "top-7" : "top-3"}`}>
          Live Scan
        </span>
      ) : null}
      {many ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            className="absolute inset-y-0 left-0 z-20 w-1/3"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => go(current - 1)}
          />
          <button
            type="button"
            aria-label="Next photo"
            className="absolute inset-y-0 right-0 z-20 w-1/3"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => go(current + 1)}
          />
        </>
      ) : null}
    </div>
  );
}
