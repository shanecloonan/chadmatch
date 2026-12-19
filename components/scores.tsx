"use client";

import { Copy, Resolved } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { formatStature } from "@/lib/format";
import { ratingLine } from "@/lib/match-window";
import type { ScoreVisibility } from "@/lib/types";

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
  const line = ratingLine(peoples, votes);
  return (
    <span className={chip}>
      <Copy k="ratings.members.short" vars={{ score: line.score ?? "—", count: line.count, ratings: t(line.count === 1 ? "ratings.one" : "ratings.many") }} />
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

export function ThreeRatings({
  membersScore,
  membersCount,
  publicScore,
  publicCount,
  publicOptIn = false,
  postCallScore,
  postCallCount,
  visibility,
  mine = false,
  light = false,
}: {
  membersScore: number | null;
  membersCount: number | null;
  publicScore: number | null;
  publicCount: number | null;
  publicOptIn?: boolean | null;
  postCallScore: number | null;
  postCallCount: number | null;
  visibility: ScoreVisibility | null;
  mine?: boolean;
  light?: boolean;
}) {
  const hidden = !mine && visibility === "private";
  return (
    <div className={`grid gap-1.5 ${light ? "text-white" : "text-ink"}`}>
      <RatingRow labelKey="ratings.members" score={hidden ? null : membersScore} count={hidden ? 0 : membersCount} hidden={hidden} light={light} />
      <RatingRow
        labelKey="ratings.public"
        score={publicOptIn ? publicScore : null}
        count={publicOptIn ? publicCount : 0}
        hidden={false}
        emptyKey={publicOptIn ? "ratings.none" : "ratings.public.off"}
        light={light}
      />
      <RatingRow labelKey="ratings.postCall" score={hidden ? null : postCallScore} count={hidden ? 0 : postCallCount} hidden={hidden} light={light} />
    </div>
  );
}

function RatingRow({
  labelKey,
  score,
  count,
  hidden,
  emptyKey = "ratings.none",
  light,
}: {
  labelKey: "ratings.members" | "ratings.public" | "ratings.postCall";
  score: number | null;
  count: number | null;
  hidden: boolean;
  emptyKey?: "ratings.none" | "ratings.public.off";
  light: boolean;
}) {
  const { t } = useSiteCopy();
  const line = ratingLine(score, count);
  const value = hidden
    ? t("discover.privatePool")
    : line.score
      ? t("ratings.line", { score: line.score, count: line.count, ratings: t(line.count === 1 ? "ratings.one" : "ratings.many") })
      : t(emptyKey);
  return (
    <p className={`flex items-baseline justify-between gap-3 text-xs font-semibold ${light ? "text-white" : "text-ink"}`}>
      <span className={light ? "text-white/80" : "text-muted"}><Copy k={labelKey} /></span>
      <span><Resolved>{value}</Resolved></span>
    </p>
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
  light = false,
}: {
  height: number | null;
  weight: number | null;
  light?: boolean;
}) {
  const { t } = useSiteCopy();
  const stature = formatStature(height, weight, t);
  if (!stature) return null;
  return <p className={`text-sm font-semibold ${light ? "text-white" : "text-ink"}`}><Resolved>{stature}</Resolved></p>;
}
