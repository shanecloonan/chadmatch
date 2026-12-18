"use client";

import { Copy, Resolved } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { auditSummary, formatScore, formatStature } from "@/lib/format";
import type { AuditCounts, ScoreVisibility } from "@/lib/types";

function traitFlagged(accurate: number, low: number, high: number) {
  if (low > accurate && low >= high) return true;
  if (high > accurate && high > low) return true;
  return false;
}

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
  const { t } = useSiteCopy();
  const hidden = !mine && visibility === "private";
  const chip = light ? "chip chip-dark" : "chip chip-pink";
  if (hidden) return <span className={chip}><Copy k="discover.privatePool" /></span>;
  const score = formatScore(peoples);
  const count = votes ?? 0;
  return (
    <span className={chip}>
      <Copy k="discover.peoplesVotes" vars={{ score: score ?? "—", count, votes: t(count === 1 ? "discover.vote" : "discover.votes") }} />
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
  const { t } = useSiteCopy();
  if (visibility !== "public" || yes == null || no == null) return null;
  return (
    <span className={light ? "chip chip-dark" : "chip chip-pink"} aria-label={t("discover.yesNoAria", { yes, no })}>
      <Copy k="discover.yesNo" vars={{ yes, no }} />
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
      <i className="live-dot" aria-hidden="true" /> <Copy k="nav.liveVideoVerified" />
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
  const { t } = useSiteCopy();
  const stature = formatStature(height, weight, t);
  const summary = audit ? auditSummary(audit, t) : null;
  const flagged = audit
    ? traitFlagged(audit.height_accurate ?? 0, audit.height_shorter ?? 0, audit.height_taller ?? 0)
      || traitFlagged(audit.weight_accurate ?? 0, audit.weight_lighter ?? 0, audit.weight_heavier ?? 0)
    : false;
  if (!stature && !summary) return null;
  return (
    <div className="space-y-1.5">
      {stature ? <p className={`text-sm font-semibold ${light ? "text-white" : "text-ink"}`}><Resolved>{stature}</Resolved></p> : null}
      {summary ? <p className={`rounded-2xl px-3 py-2 text-xs font-semibold leading-relaxed ${flagged ? "bg-amber-50 text-amber-950" : light ? "bg-white/15 text-white" : "bg-blush text-ink"}`}><Resolved>{summary}</Resolved></p> : null}
    </div>
  );
}
