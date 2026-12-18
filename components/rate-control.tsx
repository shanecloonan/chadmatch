"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase";
import { formatScore } from "@/lib/format";
import { Button } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";

export function RateControl({
  targetId,
  initial,
  onRated,
}: {
  targetId: string;
  initial?: number | null;
  onRated?: (result: { peoples_score: number | null; peoples_vote_count: number | null; my_vote: number | null }) => void;
}) {
  const { t, report } = useCopyText();
  const [value, setValue] = useState(initial ?? 7);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);

  async function cast() {
    setBusy(true);
    setNote(null);
    setProblem(false);
    try {
      const score = Math.round(Math.min(10, Math.max(1, value)) * 10) / 10;
      const { data, error } = await createBrowserSupabase().rpc("cm_cast_score_vote", { p_target_id: targetId, p_score: score });
      if (error) {
        setProblem(true);
        setNote(report(error));
        return;
      }
      const row = Array.isArray(data) ? data[0] : data;
      const peoples = row?.peoples_score == null ? null : Number(row.peoples_score);
      const count = row?.peoples_vote_count == null ? null : Number(row.peoples_vote_count);
      const mine = row?.my_vote == null ? score : Number(row.my_vote);
      onRated?.({ peoples_score: Number.isFinite(peoples as number) ? peoples : null, peoples_vote_count: count, my_vote: mine });
      setNote(peoples == null ? t("discover.rate.privateSaved") : t("discover.rate.saved", { score: formatScore(peoples) ?? "", count: count ?? 0 }));
    } catch (cause) {
      setProblem(true);
      setNote(report(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span><Copy k="discover.rate.label" /></span>
        <span className="font-serif text-2xl leading-none">{value.toFixed(1)}</span>
      </div>
      <input
        aria-label={t("discover.rate.aria")}
        type="range"
        min={1}
        max={10}
        step={0.1}
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
        className="w-full accent-pink"
      />
      <Button type="button" className="w-full" onClick={() => void cast()} disabled={busy}>
        {busy ? <Copy k="nav.saving" /> : initial ? <Copy k="nav.updateRating" /> : <Copy k="nav.rate" />}
      </Button>
      {note ? <p className={`text-xs ${problem ? "text-rose-700" : "text-muted"}`}>{problem ? <Shown text={note} /> : <Resolved>{note}</Resolved>}</p> : null}
    </div>
  );
}
