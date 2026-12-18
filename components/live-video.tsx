"use client";

import { useEffect, useRef, useState } from "react";
import { Portrait } from "@/components/portrait";
import { signedUrl } from "@/lib/storage";
import { useSiteCopy } from "@/components/SiteCopyProvider";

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
}: {
  videoPath: string;
  posterPath?: string | null;
  alt: string;
  className?: string;
}) {
  const { t } = useSiteCopy();
  const videoRef = useRef<HTMLVideoElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancel = false;
    setFailed(false);
    setVideoUrl(null);
    void Promise.all([signedUrl("cm-scans", videoPath), signedUrl("cm-scans", posterPath)]).then(([video, poster]) => {
      if (cancel) return;
      setVideoUrl(video);
      setPosterUrl(poster);
      if (!video) setFailed(true);
    });
    return () => {
      cancel = true;
    };
  }, [posterPath, videoPath]);

  const bind = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (!node) return;
    prepareInlineVideo(node);
    void node.play().catch(() => undefined);
  };

  function toggle(event: React.PointerEvent<HTMLButtonElement>) {
    const origin = press.current;
    press.current = null;
    if (!origin) return;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 12) return;
    event.stopPropagation();
    const node = videoRef.current;
    if (!node) return;
    if (node.paused) void node.play().catch(() => undefined);
    else node.pause();
  }

  if (failed || !videoUrl) {
    return <Portrait path={posterPath} alt={alt} className={className} />;
  }

  return (
    <div className={`relative ${className}`}>
      <video
        ref={bind}
        src={videoUrl}
        poster={posterUrl ?? undefined}
        muted
        loop
        playsInline
        autoPlay
        controls={false}
        disablePictureInPicture
        onError={() => setFailed(true)}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        aria-label={t("nav.playPause")}
        className="absolute inset-0 z-10"
        onPointerDown={(event) => {
          press.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={toggle}
        onPointerCancel={() => {
          press.current = null;
        }}
      />
    </div>
  );
}
