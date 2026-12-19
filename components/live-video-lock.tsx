"use client";

import { Copy, Shown } from "@/components/copy";
import { LiveVideoPlayer } from "@/components/live-video";
import { formatUnlockDate } from "@/lib/format";
import type { LiveVideoLock } from "@/lib/live-video";

export function LiveVideoLockNotice({ id = "live-video-lock-notice" }: { id?: string }) {
  return (
    <div id={id} role="note" className="rounded-2xl border border-amber-300 bg-amber-50 px-3 py-3 text-sm leading-relaxed text-amber-950">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-800"><Copy k="scan.lockNotice.kicker" /></p>
      <p className="mt-1 font-semibold"><Copy k="scan.lockNotice.title" /></p>
      <p className="mt-1"><Copy k="scan.lockNotice.body" /></p>
    </div>
  );
}

export function LiveVideoLockCard({
  lock,
  message,
  videoPath,
  posterPath,
  alt,
  variant = "full",
}: {
  lock: LiveVideoLock | null;
  message?: string | null;
  videoPath?: string | null;
  posterPath?: string | null;
  alt: string;
  variant?: "full" | "compact";
}) {
  const date = lock ? formatUnlockDate(lock.unlockAt) : "";
  const oneDay = lock?.daysLeft === 1;
  return (
    <section className="space-y-3" aria-live="polite">
      {variant === "full" && videoPath ? (
        <div className="relative overflow-hidden rounded-[28px] bg-blush">
          <LiveVideoPlayer videoPath={videoPath} posterPath={posterPath} alt={alt} className="aspect-[3/4] w-full" />
          <p className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"><Copy k="scan.locked.badge" /></p>
        </div>
      ) : null}
      <div className={`rounded-3xl border border-amber-200 bg-amber-50 text-amber-950 ${variant === "compact" ? "p-4" : "px-4 py-4"}`}>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800"><Copy k="scan.locked.kicker" /></p>
        {lock ? (
          <>
            <h2 className="mt-2 font-serif text-3xl leading-none">
              {oneDay ? <Copy k="scan.locked.titleOne" /> : <Copy k="scan.locked.titleMany" vars={{ days: lock.daysLeft }} />}
            </h2>
            <p className="mt-2 text-sm font-semibold">
              {oneDay ? <Copy k="profile.lockedOne" vars={{ date }} /> : <Copy k="profile.lockedMany" vars={{ date, days: lock.daysLeft }} />}
            </p>
          </>
        ) : (
          <h2 className="mt-2 font-serif text-3xl leading-none"><Copy k="scan.locked.titleFallback" /></h2>
        )}
        {lock || !message ? <p className="mt-2 text-sm leading-relaxed"><Copy k="scan.locked.detail" /></p> : null}
        {message ? <p className="mt-2 text-sm leading-relaxed"><Shown text={message} /></p> : null}
      </div>
    </section>
  );
}
