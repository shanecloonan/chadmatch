"use client";

import { Copy } from "@/components/copy";
import { formatScore } from "@/lib/format";

export function PublicFeedBadge({
  optedIn,
  score,
  votes,
  light = false,
}: {
  optedIn?: boolean | null;
  score?: number | null;
  votes?: number | null;
  light?: boolean;
}) {
  if (!optedIn) return null;
  const shown = formatScore(score);
  const count = votes ?? 0;
  return (
    <span className={light ? "chip chip-dark" : "chip chip-pink"}>
      <Copy k="feed.badge" />
      {shown && count > 0 ? (
        <>
          {" · "}
          <Copy k="feed.badgeScore" vars={{ score: shown, count }} />
        </>
      ) : null}
    </span>
  );
}
