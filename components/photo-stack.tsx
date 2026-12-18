"use client";

import { useEffect, useState } from "react";
import { LiveVideoPlayer } from "@/components/live-video";
import { Portrait } from "@/components/portrait";
import { Copy } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export function PhotoStack({
  avatarPath,
  videoPath,
  extraPaths,
  alt,
  className = "",
}: {
  avatarPath: string | null | undefined;
  videoPath?: string | null;
  extraPaths?: string[] | null;
  alt: string;
  className?: string;
}) {
  const { t } = useSiteCopy();
  const extras = (extraPaths ?? []).filter(Boolean).slice(0, 3);
  const slides = [videoPath || avatarPath || "", ...extras];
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
      {current === 0 && videoPath ? (
        <LiveVideoPlayer videoPath={videoPath} posterPath={avatarPath} alt={alt} className="h-full w-full" />
      ) : (
        <Portrait path={(current === 0 ? avatarPath : slides[current]) || null} alt={alt} className="h-full w-full" />
      )}
      {many ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex gap-1">
          {slides.map((_, slide) => (
            <span key={slide} className={`h-1 flex-1 rounded-full ${slide === current ? "bg-white" : "bg-white/40"}`} />
          ))}
        </div>
      ) : null}
      {current === 0 && videoPath ? (
        <span className={`pointer-events-none absolute left-3 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white ${many ? "top-7" : "top-3"}`}>
          <Copy k="nav.liveVideo" />
        </span>
      ) : null}
      {many ? (
        <>
          <button
            type="button"
            aria-label={t("nav.previousPhoto")}
            className="absolute inset-y-0 left-0 z-20 w-1/3"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => go(current - 1)}
          />
          <button
            type="button"
            aria-label={t("nav.nextPhoto")}
            className="absolute inset-y-0 right-0 z-20 w-1/3"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => go(current + 1)}
          />
        </>
      ) : null}
    </div>
  );
}
