import { auditSummary, formatScore, formatStature } from "@/lib/format";
import type { AuditCounts, ScoreVisibility } from "@/lib/types";

export function ScorePills({
  scan,
  peoples,
  votes,
  visibility,
  mine = false,
  light = false,
}: {
  scan: number | null;
  peoples: number | null;
  votes: number | null;
  visibility: ScoreVisibility | null;
  mine?: boolean;
  light?: boolean;
}) {
  const hidden = !mine && (visibility === "private" || scan == null);
  if (hidden) return <span className={light ? "chip chip-dark" : "chip chip-pink"}>Private Pool · Verified</span>;
  const scanText = formatScore(scan);
  const peopleText = peoples == null ? "—" : `${formatScore(peoples)} (${votes ?? 0})`;
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={light ? "chip chip-dark" : "chip chip-pink"}>Scan {scanText ?? "—"}</span>
      <span className={light ? "chip chip-dark" : "chip"}>People&apos;s {peopleText}</span>
    </div>
  );
}

export function VerifiedBadge() {
  return (
    <span className="chip chip-pink">
      <i className="live-dot" aria-hidden="true" /> Live-Scan Verified
    </span>
  );
}

export function BodyStats({
  height,
  weight,
  audit,
  light = false,
}: {
  height: number | null;
  weight: number | null;
  audit?: AuditCounts | null;
  light?: boolean;
}) {
  const stature = formatStature(height, weight);
  const summary = audit ? auditSummary(audit) : null;
  const flagged = summary ? /than stated/.test(summary) : false;
  if (!stature && !summary) return null;
  return (
    <div className="space-y-1.5">
      {stature ? <p className={`text-sm font-semibold ${light ? "text-white" : "text-ink"}`}>{stature}</p> : null}
      {summary ? <p className={`rounded-2xl px-3 py-2 text-xs font-semibold leading-relaxed ${flagged ? "bg-amber-50 text-amber-950" : light ? "bg-white/15 text-white" : "bg-blush text-ink"}`}>{summary}</p> : null}
    </div>
  );
}
