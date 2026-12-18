import { auditSummary, formatScore, formatStature } from "@/lib/format";
import type { AuditCounts, ScoreVisibility } from "@/lib/types";

export function ScorePills({
  peoples,
  votes,
  visibility,
  mine = false,
  light = false,
}: {
  peoples: number | null;
  votes: number | null;
  visibility: ScoreVisibility | null;
  mine?: boolean;
  light?: boolean;
}) {
  const hidden = !mine && visibility === "private";
  if (hidden) return <span className={light ? "chip chip-dark" : "chip chip-pink"}>Private pool</span>;
  const score = formatScore(peoples);
  const count = votes ?? 0;
  return (
    <span className={light ? "chip chip-dark" : "chip chip-pink"}>
      People&apos;s {score ?? "—"}/10 · {count} {count === 1 ? "vote" : "votes"}
    </span>
  );
}

export function SwipeCountPill({
  yes,
  no,
  visibility,
  light = false,
}: {
  yes: number | null;
  no: number | null;
  visibility: ScoreVisibility | null;
  light?: boolean;
}) {
  if (visibility !== "public" || yes == null || no == null) return null;
  return (
    <span className={light ? "chip chip-dark" : "chip chip-pink"} aria-label={`${yes} Yes, ${no} No`}>
      {yes} Yes · {no} No
    </span>
  );
}

export function ScoreRow({
  peoples,
  votes,
  visibility,
  yes = null,
  no = null,
  mine = false,
  light = false,
}: {
  peoples: number | null;
  votes: number | null;
  visibility: ScoreVisibility | null;
  yes?: number | null;
  no?: number | null;
  mine?: boolean;
  light?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ScorePills peoples={peoples} votes={votes} visibility={visibility} mine={mine} light={light} />
      <SwipeCountPill yes={yes} no={no} visibility={visibility} light={light} />
    </div>
  );
}

export function VerifiedBadge() {
  return (
    <span className="chip chip-pink">
      <i className="live-dot" aria-hidden="true" /> Live Video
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
