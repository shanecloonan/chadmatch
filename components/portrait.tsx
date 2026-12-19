"use client";

import { useEffect, useState } from "react";
import { signedUrl } from "@/lib/storage";

export function Portrait({
  path,
  alt,
  className = "",
  bucket = "cm-scans",
}: {
  path: string | null | undefined;
  alt: string;
  className?: string;
  bucket?: "cm-scans" | "cm-chat-media";
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancel = false;
    if (!path) {
      setUrl(null);
      return;
    }
    if (path.startsWith("/") || path.startsWith("https://") || path.startsWith("http://") || path.startsWith("blob:")) {
      setUrl(path);
      return;
    }
    void signedUrl(bucket, path).then((next) => {
      if (!cancel) setUrl(next);
    });
    return () => {
      cancel = true;
    };
  }, [bucket, path]);

  if (!url) {
    return <div className={`grid place-items-center bg-blush-2 text-sm font-semibold text-pink ${className}`}>{alt.slice(0, 1).toUpperCase()}</div>;
  }
  return <img src={url} alt={alt} className={`object-cover ${className}`} />;
}
