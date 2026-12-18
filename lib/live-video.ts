export const VIDEO_MIME_CANDIDATES = [
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
] as const;

export type VideoContentType = "video/mp4" | "video/webm" | "video/quicktime";

export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 30;

/** `null` when MediaRecorder is missing. `""` when it exists but none of the preferred types report support. */
export function pickRecorderMime() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const type of VIDEO_MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

export function videoContentType(raw: string | null | undefined): VideoContentType | null {
  const type = (raw ?? "").toLowerCase();
  if (type.includes("mp4")) return "video/mp4";
  if (type.includes("quicktime") || type.includes("mov")) return "video/quicktime";
  if (type.includes("webm")) return "video/webm";
  return null;
}

export function extensionFor(type: VideoContentType) {
  if (type === "video/mp4") return "mp4";
  if (type === "video/quicktime") return "mov";
  return "webm";
}

export function contentTypeFromFile(file: File): VideoContentType | null {
  const fromType = videoContentType(file.type);
  if (fromType) return fromType;
  const name = file.name.toLowerCase();
  if (name.endsWith(".mp4") || name.endsWith(".m4v")) return "video/mp4";
  if (name.endsWith(".mov") || name.endsWith(".qt")) return "video/quicktime";
  if (name.endsWith(".webm")) return "video/webm";
  return null;
}
