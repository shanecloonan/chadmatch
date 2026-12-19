export const MATCH_VIDEO_WINDOW_MS = 24 * 60 * 60 * 1000;

export type MatchLifecycle = {
  status: string;
  created_at: string;
  video_call_deadline_at?: string | null;
  video_call_completed_at?: string | null;
};

export function videoCallDeadlineMs(match: Pick<MatchLifecycle, "created_at" | "video_call_deadline_at">) {
  if (match.video_call_deadline_at) {
    const stamped = new Date(match.video_call_deadline_at).getTime();
    if (Number.isFinite(stamped)) return stamped;
  }
  const created = new Date(match.created_at).getTime();
  return Number.isFinite(created) ? created + MATCH_VIDEO_WINDOW_MS : NaN;
}

export function videoCallCompleted(match: Pick<MatchLifecycle, "video_call_completed_at">) {
  return Boolean(match.video_call_completed_at);
}

export function matchWindowOpen(match: MatchLifecycle, now = Date.now()) {
  if (match.status !== "active") return false;
  if (videoCallCompleted(match)) return true;
  const deadline = videoCallDeadlineMs(match);
  return Number.isFinite(deadline) && deadline > now;
}

export function matchExpired(match: MatchLifecycle, now = Date.now()) {
  if (match.status === "expired") return true;
  if (match.status !== "active") return false;
  if (videoCallCompleted(match)) return false;
  const deadline = videoCallDeadlineMs(match);
  return Number.isFinite(deadline) && deadline <= now;
}

export function remainingCallWindowMs(match: MatchLifecycle, now = Date.now()) {
  if (videoCallCompleted(match) || match.status !== "active") return 0;
  const deadline = videoCallDeadlineMs(match);
  if (!Number.isFinite(deadline)) return 0;
  return Math.max(0, deadline - now);
}

export function ratingLine(score: number | null | undefined, count: number | null | undefined) {
  const votes = Math.max(0, Number(count ?? 0) || 0);
  if (score == null || !Number.isFinite(Number(score)) || votes <= 0) {
    return { score: null as string | null, count: votes };
  }
  return { score: Number(score).toFixed(1), count: votes };
}
