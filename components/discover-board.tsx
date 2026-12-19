"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart, Shuffle, X } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";
import { BAND_COPY, distanceBand, formatScore, groupByDistance, milesToKm, personAgeLine } from "@/lib/format";
import { normalizeDiscover } from "@/lib/profile";
import { hardNavigate } from "@/lib/navigate";
import { clampRating } from "@/lib/watch-gate";
import { MATCH_COLUMNS, type DiscoverProfile, type DiscoverTab, type MatchRow } from "@/lib/types";
import { AfterDarkPill } from "@/components/after-dark-preview";
import { Logo } from "@/components/logo";
import { PhotoStack } from "@/components/photo-stack";
import { BodyStats, ScoreRow, ThreeRatings, VerifiedBadge } from "@/components/scores";
import { attachPublicFeedBadges } from "@/lib/public-feed-client";
import { RateControl } from "@/components/rate-control";
import { Button, Empty, Notice } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";
import type { WatchGateSnapshot } from "@/components/live-video";

const TABS: { id: DiscoverTab; label: "discover.tab.auto" | "discover.tab.swipe" | "discover.tab.rate" }[] = [
  { id: "auto", label: "discover.tab.auto" },
  { id: "swipe", label: "discover.tab.swipe" },
  { id: "rate", label: "discover.tab.rate" },
];

const RADII = [
  { id: 10, label: "discover.radius.10" },
  { id: 25, label: "discover.radius.25" },
  { id: 50, label: "discover.radius.50" },
  { id: null, label: "discover.radius.any" },
] as const;

export function DiscoverBoard() {
  const { profile, userId, refresh } = useAuth();
  const { t, report } = useCopyText();
  const [tab, setTab] = useState<DiscoverTab>(profile?.active_mode === "swipe" ? "swipe" : "auto");
  const [radius, setRadius] = useState<number | null>(50);
  const [people, setPeople] = useState<DiscoverProfile[]>([]);
  const [band, setBand] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deckIndex, setDeckIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [match, setMatch] = useState<{ id: string; name: string } | null>(null);
  const [watchComplete, setWatchComplete] = useState(false);
  const [rating, setRating] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const { data, error: rpcError } = await supabase.rpc("cm_get_discover_profiles", {
        p_mode: tab,
        p_limit: 40,
        p_max_miles: radius,
      });
      if (rpcError) setError(report(rpcError));
      const rows = ((data ?? []) as DiscoverProfile[]).map(normalizeDiscover);
      setPeople(await attachPublicFeedBadges(rows));
      setDeckIndex(0);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setLoading(false);
    }
  }, [radius, tab, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const card = people[deckIndex];

  useEffect(() => {
    setWatchComplete(!card?.scan_video_path);
    setRating(null);
    setDrag(0);
  }, [card?.id, card?.scan_video_path]);

  const canDecide = Boolean(card) && watchComplete && rating != null && !busy;

  const onWatchChange = useCallback((state: WatchGateSnapshot) => {
    if (state.complete) setWatchComplete(true);
  }, []);

  async function chooseTab(next: DiscoverTab) {
    setTab(next);
    setNote(null);
    if (next === "rate" || !userId) return;
    try {
      const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({ active_mode: next }).eq("id", userId);
      if (updateError) setError(report(updateError));
      else await refresh();
    } catch (cause) {
      setError(report(cause));
    }
  }

  async function openMatch(row: MatchRow | null, name: string) {
    if (!row) return false;
    setMatch({ id: row.id, name });
    await refresh();
    return true;
  }

  async function swipe(person: DiscoverProfile, direction: "like" | "pass") {
    if (!userId || busy || !watchComplete || rating == null) return;
    setBusy(true);
    setDrag(0);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const score = clampRating(rating);
      const { data, error: voteError } = await supabase.rpc("cm_cast_score_vote", { p_target_id: person.id, p_score: score });
      if (voteError) {
        setError(report(voteError));
        return;
      }
      const row = Array.isArray(data) ? data[0] : data;
      const peoples = row?.peoples_score == null ? null : Number(row.peoples_score);
      const count = row?.peoples_vote_count == null ? null : Number(row.peoples_vote_count);
      const mine = row?.my_vote == null ? score : Number(row.my_vote);
      setPeople((rows) => rows.map((item) => item.id === person.id ? {
        ...item,
        peoples_score: Number.isFinite(peoples as number) ? peoples : item.peoples_score,
        peoples_vote_count: count ?? item.peoples_vote_count,
        my_vote: mine,
      } : item));
      const { error: swipeError } = await supabase.from("cm_swipes").insert({
        swiper_id: userId,
        target_id: person.id,
        direction,
        mode: "swipe",
      });
      if (swipeError) setError(report(swipeError));
      else if (direction === "like") {
        const { data: matches, error: matchError } = await supabase.from("cm_matches").select(MATCH_COLUMNS).eq("status", "active");
        if (matchError) setError(report(matchError));
        else {
          const matched = ((matches ?? []) as MatchRow[]).find((item) => item.user_a === person.id || item.user_b === person.id);
          if (matched) await openMatch(matched, person.display_name || t("nav.someone"));
        }
      }
      if (!swipeError) setDeckIndex((index) => index + 1);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (tab !== "swipe" || !card) return;
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (canDecide) void swipe(card, "pass");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (canDecide) void swipe(card, "like");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canDecide, card, tab, watchComplete, rating, busy]);

  async function findLooksmatch() {
    setBusy(true);
    setNote(null);
    setError(null);
    try {
      const { data, error: matchError } = await createBrowserSupabase().rpc("cm_auto_match", {
        p_limit: 3,
        p_max_km: milesToKm(radius),
        p_max_delta: band,
      });
      if (matchError) {
        setError(report(matchError));
        return;
      }
      const rows = (data ?? []) as MatchRow[];
      if (!rows.length) {
        setNote(t("discover.band.empty"));
        return;
      }
      if (rows.length > 1) setNote(t("discover.band.waiting", { count: rows.length }));
      await refresh();
      hardNavigate(`/matches/${rows[0].id}`);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  async function randomMatch() {
    setBusy(true);
    setNote(null);
    setError(null);
    try {
      const { data, error: matchError } = await createBrowserSupabase().rpc("cm_random_match");
      if (matchError) {
        setError(report(matchError));
        return;
      }
      const row = ((data ?? []) as MatchRow[])[0];
      if (!row) {
        setNote(t("discover.random.empty"));
        return;
      }
      hardNavigate(`/matches/${row.id}`);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  const mine = profile?.peoples_score ?? null;
  const groups = groupByDistance(people);
  const gateHint = !watchComplete ? t("discover.watch.lockActions") : rating == null ? t("discover.rate.needChoice") : null;

  return (
    <div className="space-y-4 px-4 py-4">
      <Button type="button" variant="soft" className="w-full" onClick={() => void randomMatch()} disabled={busy}><Shuffle size={16} /> <Copy k="nav.randomMatch" /></Button>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button key={item.id} type="button" onClick={() => void chooseTab(item.id)} className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${tab === item.id ? "bg-ink text-white" : "bg-blush text-ink"}`}><Copy k={item.label} /></button>
        ))}
      </div>
      <div className="flex gap-2">
        {RADII.map((item) => (
          <button key={item.label} type="button" onClick={() => setRadius(item.id)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${radius === item.id ? "bg-pink text-white" : "bg-white ring-1 ring-black/10"}`}><Copy k={item.label} /></button>
        ))}
      </div>
      {error ? <Notice><Shown text={error} /></Notice> : null}
      {note ? <Notice tone="ok"><Resolved>{note}</Resolved></Notice> : null}

      {tab === "auto" ? (
        <section className="space-y-3 rounded-3xl bg-blush p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k="discover.band.kicker" /></p>
          <h2 className="font-serif text-4xl leading-none"><Copy k="discover.band.title" vars={{ band: band.toFixed(1) }} /></h2>
          <p className="text-sm leading-relaxed text-body"><Copy k="discover.band.body" vars={{ score: formatScore(mine) ?? t("discover.band.unset") }} /></p>
          <div className="flex gap-2">
            {[1, 2].map((value) => (
              <button key={value} type="button" onClick={() => setBand(value as 1 | 2)} className={`rounded-full px-4 py-2 text-sm font-semibold ${band === value ? "bg-pink text-white" : "bg-white"}`}><Copy k="discover.band.point" vars={{ band: value.toFixed(1) }} /></button>
            ))}
          </div>
          <Button type="button" className="w-full" disabled={busy} onClick={() => void findLooksmatch()}><Copy k="discover.band.find" /></Button>
        </section>
      ) : null}

      {tab === "swipe" ? (
        card ? (
          <article
            key={card.id}
            className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_50px_rgba(255,45,120,0.12)] ring-1 ring-black/5"
            style={{ transform: `translateX(${drag}px) rotate(${drag / 28}deg)` }}
          >
            <div
              className="relative aspect-[3/4]"
              onPointerDown={(event) => {
                if (!canDecide) return;
                const start = event.clientX;
                const move = (ev: PointerEvent) => setDrag(ev.clientX - start);
                const up = (ev: PointerEvent) => {
                  const delta = ev.clientX - start;
                  if (delta > 110) void swipe(card, "like");
                  else if (delta < -110) void swipe(card, "pass");
                  else setDrag(0);
                  window.removeEventListener("pointermove", move);
                  window.removeEventListener("pointerup", up);
                  window.removeEventListener("pointercancel", up);
                };
                window.addEventListener("pointermove", move);
                window.addEventListener("pointerup", up);
                window.addEventListener("pointercancel", up);
              }}
            >
              <PhotoStack
                avatarPath={card.avatar_path}
                videoPath={card.scan_video_path}
                extraPaths={card.extra_photo_paths}
                alt={card.display_name || t("discover.alt.member")}
                className="h-full w-full"
                gatedWatch
                watchComplete={watchComplete}
                onWatchChange={onWatchChange}
              />
              <div className="absolute right-3 top-3 z-30"><AfterDarkPill person={card} /></div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 space-y-2 bg-gradient-to-t from-black/75 to-transparent p-4 pb-14 text-white">
                <p className="text-xs font-bold uppercase tracking-wider"><Copy k={BAND_COPY[distanceBand(card.distance_miles)]} /></p>
                <h2 className="font-serif text-4xl">{card.display_name} {card.birth_year ? new Date().getFullYear() - card.birth_year : ""}</h2>
                <p className="text-sm text-white/85"><Resolved>{personAgeLine(card, t)}</Resolved></p>
                <BodyStats height={card.height_cm} weight={card.weight_lbs} light />
                <ThreeRatings
                  membersScore={card.peoples_score}
                  membersCount={card.peoples_vote_count}
                  publicScore={card.public_score ?? null}
                  publicCount={card.public_vote_count ?? 0}
                  publicOptIn={card.public_feed_opt_in}
                  postCallScore={card.post_call_score}
                  postCallCount={card.post_call_vote_count}
                  visibility={card.score_visibility}
                  light
                />
                <ScoreRow peoples={card.peoples_score} votes={card.peoples_vote_count} visibility={card.score_visibility} yes={card.yes_count} no={card.no_count} light />
              </div>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex flex-wrap gap-2">
                <VerifiedBadge />
              </div>
              {card.bio ? <p className="text-sm leading-relaxed text-body">{card.bio}</p> : null}
              <RateControl
                targetId={card.id}
                initial={card.my_vote}
                locked={!watchComplete}
                requireChoice
                chosen={rating != null}
                hideSubmit
                onChoose={setRating}
                onRated={(result) => setPeople((rows) => rows.map((row) => row.id === card.id ? { ...row, ...result } : row))}
              />
              {gateHint ? <p className="text-center text-xs font-semibold text-muted"><Resolved>{gateHint}</Resolved></p> : <p className="text-center text-xs text-muted"><Copy k="discover.watch.ready" /></p>}
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="ghost" onClick={() => void swipe(card, "pass")} disabled={!canDecide}><X /> <Copy k="nav.pass" /></Button>
                <Button type="button" onClick={() => void swipe(card, "like")} disabled={!canDecide}><Heart /> <Copy k="nav.like" /></Button>
              </div>
            </div>
          </article>
        ) : loading ? <p className="text-sm text-muted"><Copy k="discover.loadingDeck" /></p> : <Empty title={t("discover.emptyDeck.title")} body={t("discover.emptyDeck.body")} />
      ) : null}

      {(tab === "auto" || tab === "rate") ? (
        loading ? <p className="text-sm text-muted"><Copy k="discover.loadingPeople" /></p> : groups.length ? groups.map((group) => (
          <section key={group.key} className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k={BAND_COPY[group.key]} /></h3>
            {group.items.map((person) => (
              <article key={person.id} className="space-y-3 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-black/5">
                <PhotoStack avatarPath={person.avatar_path} videoPath={person.scan_video_path} extraPaths={person.extra_photo_paths} alt={person.display_name || t("discover.alt.member")} className="aspect-[3/4] w-full rounded-2xl" />
                <div className="min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-2xl leading-none">{person.display_name}</h3>
                      <AfterDarkPill person={person} />
                    </div>
                    <p className="text-sm text-muted"><Resolved>{personAgeLine(person, t)}</Resolved></p>
                    <BodyStats height={person.height_cm} weight={person.weight_lbs} />
                    <ThreeRatings
                      membersScore={person.peoples_score}
                      membersCount={person.peoples_vote_count}
                      publicScore={person.public_score ?? null}
                      publicCount={person.public_vote_count ?? 0}
                      publicOptIn={person.public_feed_opt_in}
                      postCallScore={person.post_call_score}
                      postCallCount={person.post_call_vote_count}
                      visibility={person.score_visibility}
                    />
                    <ScoreRow peoples={person.peoples_score} votes={person.peoples_vote_count} visibility={person.score_visibility} yes={person.yes_count} no={person.no_count} />
                    <div className="flex flex-wrap gap-2">
                      <VerifiedBadge />
                    </div>
                </div>
                {person.bio ? <p className="text-sm leading-relaxed text-body">{person.bio}</p> : null}
                {tab === "rate" ? <RateControl targetId={person.id} initial={person.my_vote} onRated={(result) => setPeople((rows) => rows.map((row) => row.id === person.id ? { ...row, ...result } : row))} /> : null}
              </article>
            ))}
          </section>
        )) : <Empty title={t("discover.emptyPeople.title")} body={t("discover.emptyPeople.body")} />
      ) : null}

      {match ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-6" role="dialog" aria-label={t("popup.match.aria")}>
          <div className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center">
            <Logo alt={t("meta.logoAlt")} className="mx-auto h-16 w-16 rounded-full object-cover" />
            <h2 className="mt-4 font-serif text-5xl"><Copy k="popup.match.title" /></h2>
            <p className="mt-2 text-sm text-body"><Copy k="popup.match.body" vars={{ name: match.name }} /></p>
            <div className="mt-5 space-y-2">
              <Button type="button" className="w-full" onClick={() => hardNavigate(`/matches/${match.id}`)}><Copy k="popup.match.send" /></Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setMatch(null)}><Copy k="popup.match.browse" /></Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
