"use client";

import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { clampRating } from "@/lib/watch-gate";
import { hardNavigate } from "@/lib/navigate";

const QUICK_SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function CallRatingForm({
  callId,
  partnerName,
}: {
  callId: string;
  partnerName: string;
}) {
  const { t, report } = useCopyText();
  const [score, setScore] = useState<number | null>(null);
  const [matched, setMatched] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (score == null || matched == null) {
      setError(t("popup.callRate.need"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: submitError } = await createBrowserSupabase().rpc("cm_submit_match_call_rating", {
        p_call_id: callId,
        p_attractiveness_score: clampRating(score),
        p_profile_matched: matched,
      });
      if (submitError) {
        setError(report(submitError));
        return;
      }
      hardNavigate("/matches");
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 px-4 py-5">
      <div>
        <h1 className="font-serif text-4xl leading-none"><Copy k="popup.callRate.title" /></h1>
        <p className="mt-2 text-sm leading-relaxed text-body"><Copy k="popup.callRate.body" vars={{ name: partnerName }} /></p>
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold"><Copy k="popup.callRate.attract" /></legend>
        <p className="font-serif text-5xl leading-none">{score == null ? "—" : score.toFixed(1)}<span className="ml-2 font-sans text-lg text-muted">/10</span></p>
        <input
          aria-label={t("popup.callRate.attract")}
          type="range"
          min={1}
          max={10}
          step={0.1}
          value={score ?? 5.5}
          onChange={(event) => setScore(clampRating(Number(event.target.value)))}
          className="w-full accent-pink"
        />
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {QUICK_SCORES.map((pill) => (
            <button
              key={pill}
              type="button"
              aria-pressed={score != null && Math.round(score) === pill}
              onClick={() => setScore(pill)}
              className={`min-h-10 rounded-full text-sm font-bold ${score != null && Math.round(score) === pill ? "bg-pink text-white" : "bg-blush"}`}
            >
              {pill}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold"><Copy k="popup.callRate.profile" /></legend>
        <div className="grid gap-2">
          <button type="button" onClick={() => setMatched(true)} className={`h-12 rounded-full text-sm font-semibold ${matched === true ? "bg-ink text-white" : "bg-blush"}`}>
            <Copy k="popup.callRate.yes" />
          </button>
          <button type="button" onClick={() => setMatched(false)} className={`h-12 rounded-full text-sm font-semibold ${matched === false ? "bg-ink text-white" : "bg-blush"}`}>
            <Copy k="popup.callRate.no" />
          </button>
        </div>
      </fieldset>
      {error ? <Notice><Shown text={error} /></Notice> : null}
      <Button type="button" className="w-full" disabled={busy} onClick={() => void submit()}>
        {busy ? <Copy k="nav.saving" /> : <Copy k="popup.callRate.submit" />}
      </Button>
    </div>
  );
}
