export const VIDEO_MIME_CANDIDATES = [
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
] as const;

export type VideoContentType = "video/mp4" | "video/webm" | "video/quicktime";

export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 30;

const DAY_MS = 86_400_000;
/** Matches `last_scan_at + interval '30 days'` in `cm_submit_live_video` (UTC). */
export const LIVE_VIDEO_LOCK_MS = 30 * DAY_MS;

export type LiveVideoLock = {
  unlockAt: Date;
  daysLeft: number;
};

type LockProfile = {
  scan_video_path?: string | null;
  last_scan_at?: string | null;
  scan_expires_at?: string | null;
};

/**
 * A submitted live video is locked while `last_scan_at + 30 days` is still in the future.
 * The unlock instant matches the database: the later of that moment and `scan_expires_at`.
 */
export function liveVideoLock(profile: LockProfile | null | undefined, now = Date.now()): LiveVideoLock | null {
  if (!profile?.scan_video_path || !profile.last_scan_at) return null;
  const submitted = new Date(profile.last_scan_at).getTime();
  if (!Number.isFinite(submitted)) return null;
  const fromSubmit = submitted + LIVE_VIDEO_LOCK_MS;
  if (fromSubmit <= now) return null;
  const expires = profile.scan_expires_at ? new Date(profile.scan_expires_at).getTime() : NaN;
  const unlockMs = Math.max(fromSubmit, Number.isFinite(expires) ? expires : fromSubmit);
  const daysLeft = Math.max(1, Math.ceil((unlockMs - now) / DAY_MS));
  return { unlockAt: new Date(unlockMs), daysLeft };
}

function errorParts(error: unknown) {
  if (!error || typeof error !== "object") return [];
  const record = error as { message?: unknown; details?: unknown; hint?: unknown };
  return [record.message, record.details, record.hint].filter((part): part is string => typeof part === "string" && part.length > 0);
}

/** The server sentence from `cm_submit_live_video`, when the 30-day lock rejected the submit. */
export function liveVideoLockErrorText(error: unknown) {
  return errorParts(error).find((part) => /locked for 30 days/i.test(part)) ?? null;
}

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
