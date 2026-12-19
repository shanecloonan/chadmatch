"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase";
import { formatScore } from "@/lib/format";
import { clampRating } from "@/lib/watch-gate";
import { Button } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";

const QUICK_SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function RateControl({
  targetId,
  initial,
  onRated,
  locked = false,
  requireChoice = false,
  chosen = false,
  hideSubmit = false,
  onChoose,
}: {
  targetId: string;
  initial?: number | null;
  onRated?: (result: { peoples_score: number | null; peoples_vote_count: number | null; my_vote: number | null }) => void;
  locked?: boolean;
  requireChoice?: boolean;
  chosen?: boolean;
  hideSubmit?: boolean;
  onChoose?: (score: number) => void;
}) {
  const { t, report } = useCopyText();
  const [value, setValue] = useState(initial ?? (requireChoice ? 5.5 : 7));
  const [draft, setDraft] = useState((initial ?? (requireChoice ? 5.5 : 7)).toFixed(1));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);
  const selected = requireChoice ? chosen : true;

  useEffect(() => {
    const next = initial ?? (requireChoice ? 5.5 : 7);
    setValue(next);
    setDraft(next.toFixed(1));
    setNote(null);
    setProblem(false);
  }, [initial, requireChoice, targetId]);

  function choose(next: number) {
    if (locked) return;
    const score = clampRating(next);
    setValue(score);
    setDraft(score.toFixed(1));
    onChoose?.(score);
  }

  async function cast() {
    if (locked || (requireChoice && !chosen)) return;
    setBusy(true);
    setNote(null);
    setProblem(false);
    try {
      const score = clampRating(value);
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
    <div className={`relative overflow-hidden rounded-3xl ${requireChoice ? "bg-blush/70 p-3" : ""}`}>
      <div
        className={`space-y-2 transition duration-300 ${locked ? "pointer-events-none select-none blur-[5px] opacity-55" : "blur-0 opacity-100"}`}
        aria-hidden={locked}
      >
        <div className="flex items-center justify-between gap-3 text-sm font-semibold">
          <span><Copy k="discover.rate.label" /></span>
          <label className="flex items-baseline gap-1">
            <span className="sr-only"><Copy k="discover.rate.input" /></span>
            <input
              aria-label={t("discover.rate.input")}
              type="number"
              inputMode="decimal"
              min={1}
              max={10}
              step={0.1}
              disabled={locked}
              value={selected ? draft : ""}
              placeholder="—"
              onChange={(event) => {
                setDraft(event.target.value);
                const parsed = Number(event.target.value);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 10) choose(parsed);
              }}
              onBlur={() => {
                const parsed = Number(draft);
                if (Number.isFinite(parsed)) choose(parsed);
                else setDraft(selected ? value.toFixed(1) : "");
              }}
              className="w-[4.4rem] rounded-xl border border-black/10 bg-white px-2 py-1 text-right font-serif text-2xl leading-none outline-none"
            />
          </label>
        </div>
        <input
          aria-label={t("discover.rate.aria")}
          type="range"
          min={1}
          max={10}
          step={0.1}
          value={value}
          disabled={locked}
          onChange={(event) => choose(Number(event.target.value))}
          className="w-full accent-pink"
        />
        {requireChoice ? (
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {QUICK_SCORES.map((score) => {
              const active = selected && Math.round(value) === score;
              return (
                <button
                  key={score}
                  type="button"
                  disabled={locked}
                  aria-pressed={active}
                  aria-label={t("discover.rate.pill", { score })}
                  onClick={() => choose(score)}
                  className={`min-h-10 rounded-full text-sm font-bold ${active ? "bg-pink text-white" : "bg-white text-ink ring-1 ring-black/10"}`}
                >
                  {score}
                </button>
              );
            })}
          </div>
        ) : null}
        {requireChoice && !selected ? <p className="text-xs text-muted"><Copy k="discover.rate.needChoice" /></p> : null}
        {initial != null && requireChoice ? <p className="text-xs text-muted"><Copy k="discover.rate.previous" vars={{ score: formatScore(initial) ?? "" }} /></p> : null}
        {hideSubmit ? null : (
          <Button type="button" className="w-full" onClick={() => void cast()} disabled={busy || locked || (requireChoice && !chosen)}>
            {busy ? <Copy k="nav.saving" /> : initial ? <Copy k="nav.updateRating" /> : <Copy k="nav.rate" />}
          </Button>
        )}
        {note ? <p className={`text-xs ${problem ? "text-rose-700" : "text-muted"}`}>{problem ? <Shown text={note} /> : <Resolved>{note}</Resolved>}</p> : null}
      </div>
      {locked ? (
        <div className="absolute inset-0 z-10 grid place-items-center bg-white/35 px-4 text-center">
          <p className="rounded-full bg-ink/85 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white">
            <Copy k="discover.rate.locked" />
          </p>
        </div>
      ) : null}
    </div>
  );
}
