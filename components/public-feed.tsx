"use client";

import { useCallback, useEffect, useState } from "react";
import { LiveVideoPlayer } from "@/components/live-video";
import { Portrait } from "@/components/portrait";
import { ThreeRatings } from "@/components/scores";
import { Button, Empty, Notice } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";
import { ageFromYear, formatScore } from "@/lib/format";
import { clampRating } from "@/lib/watch-gate";
import { genderLabel } from "@/lib/site-copy";
import type { PublicFeedProfile } from "@/lib/public-feed";

const QUICK_SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function placeLine(person: PublicFeedProfile) {
  return [person.city, person.region].filter(Boolean).join(", ");
}

function FeedCard({
  person,
  onVoted,
}: {
  person: PublicFeedProfile;
  onVoted: (next: PublicFeedProfile) => void;
}) {
  const { t, report } = useCopyText();
  const [value, setValue] = useState(person.my_score ?? 7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const voted = person.already_voted;
  const age = ageFromYear(person.birth_year);
  useEffect(() => {
    setValue(person.my_score ?? 7);
    setError(null);
  }, [person.id, person.my_score]);

  async function vote() {
    if (voted || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/public-feed/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId: person.id, score: clampRating(value) }),
      });
      const payload = await response.json() as {
        error?: string;
        score?: number;
        public_score?: number | null;
        public_vote_count?: number;
      };
      if (!response.ok) {
        setError(payload.error || t("shared.errorGeneric"));
        return;
      }
      onVoted({
        ...person,
        already_voted: true,
        my_score: payload.score ?? clampRating(value),
        public_score: payload.public_score ?? person.public_score,
        public_vote_count: payload.public_vote_count ?? person.public_vote_count,
      });
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_50px_rgba(255,45,120,0.12)] ring-1 ring-black/5">
      <div className="relative aspect-[3/4] bg-blush">
        {person.video_url ? (
          <LiveVideoPlayer videoPath={person.video_url} posterPath={person.poster_url} alt={person.display_name || t("nav.member")} className="h-full w-full" />
        ) : (
          <Portrait path={person.poster_url} alt={person.display_name || t("nav.member")} className="h-full w-full" />
        )}
        <p className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
          <Copy k="feed.card.live" />
        </p>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h2 className="font-serif text-4xl leading-none">
            {person.display_name || t("nav.member")}
            {age != null ? <span className="ml-2 font-sans text-lg text-muted">{age}</span> : null}
          </h2>
          <p className="mt-2 text-sm capitalize text-muted">
            <Resolved>{genderLabel(person.gender, t)}</Resolved>
            {placeLine(person) ? <> · <Resolved>{placeLine(person)}</Resolved></> : null}
          </p>
        </div>
        <ThreeRatings
          membersScore={person.peoples_score}
          membersCount={person.peoples_vote_count}
          publicScore={person.public_score}
          publicCount={person.public_vote_count}
          publicOptIn
          postCallScore={person.post_call_score}
          postCallCount={person.post_call_vote_count}
          visibility={person.score_visibility}
        />
        {person.bio ? <p className="text-sm leading-relaxed text-body">{person.bio}</p> : null}
        {voted ? (
          <p className="rounded-2xl bg-blush px-3 py-3 text-sm font-semibold">
            <Copy k="feed.card.voted" vars={{ score: formatScore(person.my_score) ?? "" }} />
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span><Copy k="feed.card.rate" /></span>
              <span className="font-serif text-2xl leading-none">{value.toFixed(1)}</span>
            </div>
            <input
              aria-label={t("feed.card.rateAria")}
              type="range"
              min={1}
              max={10}
              step={0.1}
              value={value}
              onChange={(event) => setValue(Number(event.target.value))}
              className="w-full accent-pink"
            />
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
              {QUICK_SCORES.map((pill) => {
                const active = Math.round(value) === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    aria-pressed={active}
                    aria-label={t("discover.rate.pill", { score: pill })}
                    onClick={() => setValue(pill)}
                    className={`min-h-10 rounded-full text-sm font-bold ${active ? "bg-pink text-white" : "bg-white text-ink ring-1 ring-black/10"}`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>
            <Button type="button" className="w-full" disabled={busy} onClick={() => void vote()}>
              {busy ? <Copy k="nav.saving" /> : <Copy k="feed.card.submit" />}
            </Button>
          </div>
        )}
        {error ? <Notice><Shown text={error} /></Notice> : null}
      </div>
    </article>
  );
}

export function PublicFeedBoard() {
  const { t, report } = useCopyText();
  const [people, setPeople] = useState<PublicFeedProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/public-feed", { cache: "no-store" });
      const payload = await response.json() as { profiles?: PublicFeedProfile[]; error?: string };
      if (!response.ok) {
        setError(payload.error || t("shared.errorGeneric"));
        setPeople([]);
        return;
      }
      setPeople(payload.profiles ?? []);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setLoading(false);
    }
  }, [report, t]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4 px-4 py-4">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k="feed.kicker" /></p>
        <h1 className="font-serif text-4xl leading-none"><Copy k="feed.title" /></h1>
        <p className="text-sm leading-relaxed text-body"><Copy k="feed.lede" /></p>
      </div>
      {error ? <Notice><Shown text={error} /></Notice> : null}
      {loading ? <p className="text-sm text-muted"><Copy k="feed.loading" /></p> : null}
      {!loading && !people.length ? <Empty title={t("feed.empty.title")} body={t("feed.empty.body")} /> : null}
      {people.map((person) => (
        <FeedCard
          key={person.id}
          person={person}
          onVoted={(next) => setPeople((rows) => rows.map((row) => row.id === next.id ? next : row))}
        />
      ))}
      <section className="rounded-[28px] bg-[#161317] px-5 py-6 text-white">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#e7b4c8]"><Copy k="feed.cta.kicker" /></p>
        <h2 className="mt-2 font-serif text-4xl leading-none"><Copy k="feed.cta.title" /></h2>
        <p className="mt-3 text-sm leading-relaxed text-white/80"><Copy k="feed.cta.body" /></p>
        <a href="/auth?mode=signup" className="btn btn-primary mt-5 w-full"><Copy k="feed.cta.button" /></a>
      </section>
    </div>
  );
}
