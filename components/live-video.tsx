"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Portrait } from "@/components/portrait";
import { signedUrl } from "@/lib/storage";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { Copy } from "@/components/copy";
import {
  WATCH_LOAD_TIMEOUT_MS,
  guardedSeekTime,
  hasWatchedFull,
  isUsableDuration,
  nextWatchedTime,
  remainingSeconds,
  watchProgress,
} from "@/lib/watch-gate";

export type WatchGateSnapshot = {
  complete: boolean;
  remaining: number | null;
  progress: number;
  duration: number | null;
  failed: boolean;
};

function isDirectMedia(path: string) {
  return path.startsWith("/") || path.startsWith("https://") || path.startsWith("http://") || path.startsWith("blob:");
}

export function prepareInlineVideo(video: HTMLVideoElement) {
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute("muted", "");
  video.setAttribute("autoplay", "");
  video.setAttribute("playsinline", "true");
  video.setAttribute("webkit-playsinline", "true");
}

export function LiveVideoPlayer({
  videoPath,
  posterPath,
  alt,
  className = "",
  gated = false,
  onWatchChange,
}: {
  videoPath: string;
  posterPath?: string | null;
  alt: string;
  className?: string;
  gated?: boolean;
  onWatchChange?: (state: WatchGateSnapshot) => void;
}) {
  const { t } = useSiteCopy();
  const videoRef = useRef<HTMLVideoElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const maxWatched = useRef(0);
  const ended = useRef(false);
  const complete = useRef(false);
  const onWatchChangeRef = useRef(onWatchChange);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [duration, setDuration] = useState<number | null>(null);
  const [watched, setWatched] = useState(0);
  const [watchComplete, setWatchComplete] = useState(!gated);

  onWatchChangeRef.current = onWatchChange;

  function publish(next: Partial<WatchGateSnapshot> & { complete: boolean; failed?: boolean }) {
    const snap: WatchGateSnapshot = {
      complete: next.complete,
      remaining: next.remaining ?? remainingSeconds(duration ?? Number.NaN, watched),
      progress: next.progress ?? watchProgress(duration ?? Number.NaN, watched),
      duration: next.duration === undefined ? duration : next.duration,
      failed: next.failed ?? failed,
    };
    onWatchChangeRef.current?.(snap);
  }

  function markComplete(failedWatch = false) {
    if (complete.current) return;
    complete.current = true;
    ended.current = true;
    setWatchComplete(true);
    publish({
      complete: true,
      remaining: 0,
      progress: 1,
      failed: failedWatch,
    });
  }

  function syncFromVideo(node: HTMLVideoElement, fromSeek = false) {
    if (!gated || complete.current) return;
    const mediaDuration = node.duration;
    if (isUsableDuration(mediaDuration)) setDuration(mediaDuration);
    if (fromSeek) {
      const guarded = guardedSeekTime(maxWatched.current, node.currentTime);
      if (guarded !== node.currentTime) node.currentTime = guarded;
    } else if (!node.paused) {
      maxWatched.current = nextWatchedTime(maxWatched.current, node.currentTime);
    }
    setWatched(maxWatched.current);
    const done = hasWatchedFull(mediaDuration, maxWatched.current, ended.current || node.ended);
    if (done) {
      markComplete(false);
      return;
    }
    publish({
      complete: false,
      remaining: remainingSeconds(mediaDuration, maxWatched.current),
      progress: watchProgress(mediaDuration, maxWatched.current),
      duration: isUsableDuration(mediaDuration) ? mediaDuration : null,
      failed: false,
    });
  }

  useEffect(() => {
    let cancel = false;
    maxWatched.current = 0;
    ended.current = false;
    complete.current = !gated;
    setFailed(false);
    setVideoUrl(null);
    setPaused(false);
    setMuted(true);
    setDuration(null);
    setWatched(0);
    setWatchComplete(!gated);
    if (gated) {
      onWatchChangeRef.current?.({
        complete: false,
        remaining: null,
        progress: 0,
        duration: null,
        failed: false,
      });
    }
    const localVideo = isDirectMedia(videoPath) ? Promise.resolve(videoPath) : signedUrl("cm-scans", videoPath);
    const localPoster = posterPath && isDirectMedia(posterPath) ? Promise.resolve(posterPath) : signedUrl("cm-scans", posterPath);
    void Promise.all([localVideo, localPoster]).then(([video, poster]) => {
      if (cancel) return;
      setVideoUrl(video);
      setPosterUrl(poster);
      if (!video) setFailed(true);
    });
    return () => {
      cancel = true;
    };
  }, [gated, posterPath, videoPath]);

  useEffect(() => {
    if (!gated || !failed) return;
    markComplete(true);
  }, [failed, gated]);

  useEffect(() => {
    if (!gated || failed || watchComplete) return;
    const timer = window.setTimeout(() => {
      const node = videoRef.current;
      if (complete.current) return;
      if (!node || !isUsableDuration(node.duration) || node.readyState < 1) {
        markComplete(true);
      }
    }, WATCH_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [failed, gated, videoPath, videoUrl, watchComplete]);

  const bind = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (!node) return;
    prepareInlineVideo(node);
    node.loop = !gated;
    void node.play().catch(() => setPaused(true));
  };

  function toggle(event: React.PointerEvent<HTMLButtonElement>) {
    const origin = press.current;
    press.current = null;
    if (!origin) return;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 12) return;
    event.stopPropagation();
    const node = videoRef.current;
    if (!node) return;
    if (gated && watchComplete && node.ended) {
      node.currentTime = 0;
      void node.play().catch(() => setPaused(true));
      return;
    }
    if (node.paused) void node.play().catch(() => setPaused(true));
    else node.pause();
  }

  function toggleMute(event: React.PointerEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const node = videoRef.current;
    if (!node) return;
    const next = !node.muted;
    node.muted = next;
    node.defaultMuted = next;
    setMuted(next);
    if (node.paused) void node.play().catch(() => setPaused(true));
  }

  function replay(event: React.PointerEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const node = videoRef.current;
    if (!node) return;
    node.currentTime = 0;
    void node.play().catch(() => setPaused(true));
  }

  if (failed) {
    return <Portrait path={posterPath} alt={alt} className={className} />;
  }

  if (!videoUrl) {
    return (
      <div className={`relative grid place-items-center bg-blush ${className}`}>
        <Portrait path={posterPath} alt={alt} className="h-full w-full" />
        {gated ? (
          <p className="absolute inset-x-3 bottom-3 z-20 rounded-full bg-black/60 px-3 py-2 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-white">
            <Copy k="discover.watch.loading" />
          </p>
        ) : null}
      </div>
    );
  }

  const remaining = remainingSeconds(duration ?? Number.NaN, watched);
  const progress = watchComplete ? 1 : watchProgress(duration ?? Number.NaN, watched);

  return (
    <div className={`relative ${className}`}>
      <video
        ref={bind}
        src={videoUrl}
        poster={posterUrl ?? undefined}
        muted={muted}
        loop={!gated}
        playsInline
        autoPlay
        controls={false}
        disablePictureInPicture
        preload={gated ? "auto" : "metadata"}
        onError={() => setFailed(true)}
        onLoadedMetadata={(event) => {
          const node = event.currentTarget;
          if (gated && !isUsableDuration(node.duration)) {
            markComplete(true);
            return;
          }
          syncFromVideo(node);
        }}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(event) => syncFromVideo(event.currentTarget)}
        onSeeking={(event) => {
          if (!gated || complete.current) return;
          syncFromVideo(event.currentTarget, true);
        }}
        onSeeked={(event) => {
          if (!gated || complete.current) return;
          syncFromVideo(event.currentTarget, true);
        }}
        onEnded={(event) => {
          if (!gated) return;
          const node = event.currentTarget;
          ended.current = true;
          if (isUsableDuration(node.duration)) maxWatched.current = Math.max(maxWatched.current, node.duration);
          markComplete(false);
        }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        aria-label={watchComplete && gated ? t("discover.watch.replay") : t("nav.playPause")}
        className="absolute inset-0 z-10"
        onPointerDown={(event) => {
          press.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={toggle}
        onPointerCancel={() => {
          press.current = null;
        }}
      />
      {gated ? (
        <>
          <div className="pointer-events-none absolute inset-x-3 top-12 z-20 text-white">
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-pink transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <p className="inline-flex rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]">
              {watchComplete ? (
                <Copy k="discover.watch.done" />
              ) : remaining == null ? (
                <Copy k="discover.watch.loading" />
              ) : (
                <Copy k="discover.watch.countdown" vars={{ seconds: remaining }} />
              )}
            </p>
          </div>
          <div className="absolute bottom-3 right-3 z-30 flex gap-2">
            <button
              type="button"
              aria-label={muted ? t("discover.watch.unmute") : t("discover.watch.mute")}
              className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={toggleMute}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            {watchComplete ? (
              <button
                type="button"
                aria-label={t("discover.watch.replay")}
                className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={replay}
              >
                <RotateCcw size={16} />
              </button>
            ) : paused ? (
              <span className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white" aria-hidden="true">
                <Play size={16} />
              </span>
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white" aria-hidden="true">
                <Pause size={16} />
              </span>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
