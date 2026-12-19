export const WATCH_END_SLACK = 0.25;
export const SEEK_SLACK = 0.35;
export const PLAYBACK_JUMP = 1.25;
export const WATCH_LOAD_TIMEOUT_MS = 12_000;

export function clampRating(value: number) {
  const next = Math.round(Math.min(10, Math.max(1, value)) * 10) / 10;
  return Number.isFinite(next) ? next : 1;
}

export function remainingSeconds(duration: number, watched: number) {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  return Math.max(0, Math.ceil(duration - Math.max(0, watched)));
}

export function watchProgress(duration: number, watched: number) {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(1, Math.max(0, watched / duration));
}

export function hasWatchedFull(duration: number, watched: number, ended: boolean) {
  if (ended) return true;
  if (!Number.isFinite(duration) || duration <= 0) return false;
  return watched + WATCH_END_SLACK >= duration;
}

export function nextWatchedTime(maxWatched: number, currentTime: number) {
  if (!Number.isFinite(currentTime) || currentTime < 0) return maxWatched;
  if (currentTime > maxWatched + PLAYBACK_JUMP) return maxWatched;
  return Math.max(maxWatched, currentTime);
}

export function guardedSeekTime(maxWatched: number, requested: number) {
  if (!Number.isFinite(requested)) return maxWatched;
  if (requested > maxWatched + SEEK_SLACK) return Math.max(0, maxWatched);
  return Math.max(0, requested);
}

export function isUsableDuration(duration: number) {
  return Number.isFinite(duration) && duration > 0 && duration !== Infinity;
}
