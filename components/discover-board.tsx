"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Heart, Shuffle, X } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";
import { BAND_LABEL, distanceBand, errorText, formatScore, groupByDistance, milesToKm, personAgeLine } from "@/lib/format";
import { normalizeDiscover } from "@/lib/profile";
import { hardNavigate } from "@/lib/navigate";
import type { DiscoverProfile, DiscoverTab, GlobePin, MatchRow, TierDrop } from "@/lib/types";
import { AfterDarkPill } from "@/components/after-dark-preview";
import { PhotoStack } from "@/components/photo-stack";
import { BodyStats, ScoreRow, VerifiedBadge } from "@/components/scores";
import { RateControl } from "@/components/rate-control";
import { Button, Empty, Notice } from "@/components/ui";

const GlobeView = dynamic(() => import("@/components/globe-view").then((mod) => mod.GlobeView), { ssr: false, loading: () => <p className="p-6 text-sm text-muted">Opening the globe…</p> });

const TABS: { id: DiscoverTab; label: string }[] = [
  { id: "auto", label: "Auto-Match" },
  { id: "swipe", label: "Swipe" },
  { id: "drops", label: "Tier Drops" },
  { id: "rate", label: "People's Rating" },
];

const RADII = [
  { id: 10, label: "10 mi" },
  { id: 25, label: "25 mi" },
  { id: 50, label: "50 mi" },
  { id: null, label: "Any" },
] as const;

export function DiscoverBoard() {
  const { profile, userId, refresh } = useAuth();
  const [tab, setTab] = useState<DiscoverTab>(profile?.active_mode ?? "auto");
  const [radius, setRadius] = useState<number | null>(50);
  const [view, setView] = useState<"cards" | "globe">("cards");
  const [people, setPeople] = useState<DiscoverProfile[]>([]);
  const [drops, setDrops] = useState<TierDrop[]>([]);
  const [pins, setPins] = useState<GlobePin[]>([]);
  const [band, setBand] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deckIndex, setDeckIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [match, setMatch] = useState<{ id: string; name: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      if (tab === "drops") {
        const [{ data: dropRows, error: dropError }, { data: related, error: relatedError }] = await Promise.all([
          supabase.from("cm_tier_drops").select("id, drop_week, user_id, candidate_id, rank_order, user_locked_in, expires_at, created_at").order("rank_order"),
          supabase.rpc("cm_get_related_profiles"),
        ]);
        if (dropError || relatedError) setError(errorText(dropError || relatedError));
        setDrops((dropRows ?? []) as TierDrop[]);
        setPeople(((related ?? []) as DiscoverProfile[]).map(normalizeDiscover));
      } else {
        const { data, error: rpcError } = await supabase.rpc("cm_get_discover_profiles", {
          p_mode: tab,
          p_limit: 40,
          p_max_miles: radius,
        });
        if (rpcError) setError(errorText(rpcError));
        setPeople(((data ?? []) as DiscoverProfile[]).map(normalizeDiscover));
        setDeckIndex(0);
      }
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setLoading(false);
    }
  }, [radius, tab, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (view !== "globe") return;
    let dead = false;
    void (async () => {
      try {
        const { data, error: pinError } = await createBrowserSupabase().rpc("cm_get_globe_pins");
        if (dead) return;
        if (pinError) setError(errorText(pinError));
        setPins((data ?? []) as GlobePin[]);
      } catch (cause) {
        if (!dead) setError(errorText(cause));
      }
    })();
    return () => {
      dead = true;
    };
  }, [view]);

  async function chooseTab(next: DiscoverTab) {
    setTab(next);
    setNote(null);
    if (next === "rate" || !userId) return;
    try {
      const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({ active_mode: next }).eq("id", userId);
      if (updateError) setError(errorText(updateError));
      else await refresh();
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  async function openMatch(row: MatchRow | null, name: string) {
    if (!row) return false;
    setMatch({ id: row.id, name });
    await refresh();
    return true;
  }

  async function swipe(person: DiscoverProfile, direction: "like" | "pass") {
    if (!userId || busy) return;
    setBusy(true);
    setDrag(0);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const { error: swipeError } = await supabase.from("cm_swipes").insert({
        swiper_id: userId,
        target_id: person.id,
        direction,
        mode: "swipe",
      });
      if (swipeError) setError(errorText(swipeError));
      else if (direction === "like") {
        const { data, error: matchError } = await supabase.from("cm_matches").select("id, user_a, user_b, mode, score_delta, status, created_at").eq("status", "active");
        if (matchError) setError(errorText(matchError));
        else {
          const row = ((data ?? []) as MatchRow[]).find((item) => item.user_a === person.id || item.user_b === person.id);
          if (row) await openMatch(row, person.display_name || "Someone");
        }
      }
      setDeckIndex((index) => index + 1);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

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
        setError(errorText(matchError));
        return;
      }
      const rows = (data ?? []) as MatchRow[];
      if (!rows.length) {
        setNote("Nobody in your looksmatch band is nearby right now. Widen the band or the distance.");
        return;
      }
      if (rows.length > 1) setNote(`${rows.length} looksmatch intros are waiting in Matches.`);
      await refresh();
      hardNavigate(`/matches/${rows[0].id}`);
    } catch (cause) {
      setError(errorText(cause));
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
        setError(errorText(matchError));
        return;
      }
      const row = ((data ?? []) as MatchRow[])[0];
      if (!row) {
        setNote("No new random match is free in your pool right now.");
        return;
      }
      hardNavigate(`/matches/${row.id}`);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function lockIn(drop: TierDrop, name: string) {
    setBusy(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const { error: lockError } = await supabase.from("cm_tier_drops").update({ user_locked_in: true }).eq("id", drop.id);
      if (lockError) {
        setError(errorText(lockError));
        return;
      }
      const { data, error: matchError } = await supabase.from("cm_matches").select("id, user_a, user_b, mode, score_delta, status, created_at").eq("status", "active").eq("mode", "drops");
      if (matchError) setError(errorText(matchError));
      else {
        const row = ((data ?? []) as MatchRow[]).find((item) => item.user_a === drop.candidate_id || item.user_b === drop.candidate_id);
        if (!(await openMatch(row ?? null, name))) setNote("Locked in. If they lock you too before the window closes, it's a match.");
      }
      await load();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  const mine = profile?.peoples_score ?? null;
  const card = people[deckIndex];
  const groups = groupByDistance(people);
  const relatedById = new Map(people.map((person) => [person.id, person]));
  const thursday = nextDrop(now);

  return (
    <div className="space-y-4 px-4 py-4">
      <div className="flex gap-2">
        <Button type="button" variant="soft" className="flex-1" onClick={() => void randomMatch()} disabled={busy}><Shuffle size={16} /> Random Match</Button>
        <Button type="button" variant={view === "globe" ? "primary" : "ghost"} onClick={() => setView(view === "globe" ? "cards" : "globe")}>Globe</Button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button key={item.id} type="button" onClick={() => void chooseTab(item.id)} className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${tab === item.id ? "bg-ink text-white" : "bg-blush text-ink"}`}>{item.label}</button>
        ))}
      </div>
      {view === "cards" && tab !== "drops" ? (
        <div className="flex gap-2">
          {RADII.map((item) => (
            <button key={item.label} type="button" onClick={() => setRadius(item.id)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${radius === item.id ? "bg-pink text-white" : "bg-white ring-1 ring-black/10"}`}>{item.label}</button>
          ))}
        </div>
      ) : null}
      {error ? <Notice>{error}</Notice> : null}
      {note ? <Notice tone="ok">{note}</Notice> : null}

      {view === "globe" ? <GlobeView pins={pins} /> : null}

      {view === "cards" && tab === "auto" ? (
        <section className="space-y-3 rounded-3xl bg-blush p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Looksmatch</p>
          <h2 className="font-serif text-4xl leading-none">Your band is ±{band.toFixed(1)}</h2>
          <p className="text-sm leading-relaxed text-body">Auto-Match pairs nearby, opposite-gender members in your pool whose People&apos;s Rating sits inside the band. Every vote has the same weight, including the starting rating. Yours is {formatScore(mine) ?? "not set yet"}.</p>
          <div className="flex gap-2">
            {[1, 2].map((value) => (
              <button key={value} type="button" onClick={() => setBand(value as 1 | 2)} className={`rounded-full px-4 py-2 text-sm font-semibold ${band === value ? "bg-pink text-white" : "bg-white"}`}>±{value.toFixed(1)} pt</button>
            ))}
          </div>
          <Button type="button" className="w-full" disabled={busy} onClick={() => void findLooksmatch()}>Find My Looksmatch</Button>
        </section>
      ) : null}

      {view === "cards" && tab === "swipe" ? (
        card ? (
          <article className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_50px_rgba(255,45,120,0.12)] ring-1 ring-black/5" style={{ transform: `translateX(${drag}px) rotate(${drag / 28}deg)` }} onPointerDown={(event) => {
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
          }}>
            <div className="relative aspect-[3/4]">
              <PhotoStack avatarPath={card.avatar_path} videoPath={card.scan_video_path} extraPaths={card.extra_photo_paths} alt={card.display_name || "Member"} className="h-full w-full" />
              <div className="absolute right-3 top-3 z-30"><AfterDarkPill person={card} /></div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 space-y-2 bg-gradient-to-t from-black/75 to-transparent p-4 text-white">
                <p className="text-xs font-bold uppercase tracking-wider">{BAND_LABEL[distanceBand(card.distance_miles)]}</p>
                <h2 className="font-serif text-4xl">{card.display_name} {card.birth_year ? new Date().getFullYear() - card.birth_year : ""}</h2>
                <p className="text-sm text-white/85">{personAgeLine(card)}</p>
                <BodyStats height={card.height_cm} weight={card.weight_lbs} audit={card} light />
                <ScoreRow peoples={card.peoples_score} votes={card.peoples_vote_count} visibility={card.score_visibility} yes={card.yes_count} no={card.no_count} light />
              </div>
            </div>
            <div className="space-y-3 p-4">
              <VerifiedBadge />
              {card.bio ? <p className="text-sm leading-relaxed text-body">{card.bio}</p> : null}
              <RateControl targetId={card.id} initial={card.my_vote} onRated={(result) => setPeople((rows) => rows.map((row) => row.id === card.id ? { ...row, ...result } : row))} />
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="ghost" onClick={() => void swipe(card, "pass")} disabled={busy}><X /> Pass</Button>
                <Button type="button" onClick={() => void swipe(card, "like")} disabled={busy}><Heart /> Like</Button>
              </div>
            </div>
          </article>
        ) : loading ? <p className="text-sm text-muted">Loading the deck…</p> : <Empty title="The deck is clear" body="Everyone nearby in your pool has already been swiped. Try a wider radius." />
      ) : null}

      {view === "cards" && (tab === "auto" || tab === "rate") ? (
        loading ? <p className="text-sm text-muted">Finding people…</p> : groups.length ? groups.map((group) => (
          <section key={group.key} className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{group.label}</h3>
            {group.items.map((person) => (
              <article key={person.id} className="space-y-3 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-black/5">
                <PhotoStack avatarPath={person.avatar_path} videoPath={person.scan_video_path} extraPaths={person.extra_photo_paths} alt={person.display_name || "Member"} className="aspect-[3/4] w-full rounded-2xl" />
                <div className="min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-2xl leading-none">{person.display_name}</h3>
                      <AfterDarkPill person={person} />
                    </div>
                    <p className="text-sm text-muted">{personAgeLine(person)}</p>
                    <BodyStats height={person.height_cm} weight={person.weight_lbs} audit={person} />
                    <ScoreRow peoples={person.peoples_score} votes={person.peoples_vote_count} visibility={person.score_visibility} yes={person.yes_count} no={person.no_count} />
                    <VerifiedBadge />
                </div>
                {person.bio ? <p className="text-sm leading-relaxed text-body">{person.bio}</p> : null}
                {tab === "rate" ? <RateControl targetId={person.id} initial={person.my_vote} onRated={(result) => setPeople((rows) => rows.map((row) => row.id === person.id ? { ...row, ...result } : row))} /> : null}
              </article>
            ))}
          </section>
        )) : <Empty title="No one in this radius" body="Try Any, or check back after more live videos land in your pool." />
      ) : null}

      {view === "cards" && tab === "drops" ? (
        <section className="space-y-3">
          <div className="rounded-3xl bg-blush p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{thursday.open ? "Lock-in window" : "Next drop"}</p>
            <h2 className="mt-1 font-serif text-4xl">{thursday.label}</h2>
            <p className="mt-2 text-sm leading-relaxed text-body">Thursday 8:00 p.m. local, the highest-rated people in your tier arrive. You have until Friday 8:00 a.m. If you both lock in, it&apos;s a match.</p>
          </div>
          {drops.filter((drop) => new Date(drop.expires_at).getTime() > now).length ? drops.filter((drop) => new Date(drop.expires_at).getTime() > now).map((drop) => {
            const person = relatedById.get(drop.candidate_id);
            return (
              <article key={drop.id} className="space-y-3 rounded-3xl bg-white p-3 ring-1 ring-black/5">
                <PhotoStack avatarPath={person?.avatar_path} videoPath={person?.scan_video_path} extraPaths={person?.extra_photo_paths} alt={person?.display_name || "Member"} className="aspect-[3/4] w-full rounded-2xl" />
                <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-muted">#{drop.rank_order}</p>
                      {person ? <AfterDarkPill person={person} /> : null}
                    </div>
                    <h3 className="font-serif text-2xl">{person?.display_name || "Member"}</h3>
                    {person ? <p className="text-sm text-muted">{personAgeLine(person)}</p> : null}
                    {person ? <BodyStats height={person.height_cm} weight={person.weight_lbs} audit={person} /> : null}
                    {person ? <ScoreRow peoples={person.peoples_score} votes={person.peoples_vote_count} visibility={person.score_visibility} yes={person.yes_count} no={person.no_count} /> : null}
                </div>
                <Button type="button" className="w-full" disabled={busy || drop.user_locked_in} onClick={() => void lockIn(drop, person?.display_name || "Someone")}>{drop.user_locked_in ? "Locked in" : "Lock In"}</Button>
              </article>
            );
          }) : <Empty title="No drop is open" body="When Thursday 8:00 p.m. arrives, your short list will land here for twelve hours." />}
        </section>
      ) : null}

      {match ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-6" role="dialog" aria-label="It's a match">
          <div className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center">
            <img src="/chadmatch-logo.jpg" alt="Rating Match" className="mx-auto h-16 w-16 rounded-full object-cover" />
            <h2 className="mt-4 font-serif text-5xl">It&apos;s a Match!</h2>
            <p className="mt-2 text-sm text-body">{match.name} is ready to talk.</p>
            <div className="mt-5 space-y-2">
              <Button type="button" className="w-full" onClick={() => hardNavigate(`/matches/${match.id}`)}>Send a message</Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setMatch(null)}>Keep browsing</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function nextDrop(now: number) {
  const date = new Date(now);
  const opens = new Date(date);
  opens.setDate(opens.getDate() - ((opens.getDay() + 3) % 7));
  opens.setHours(20, 0, 0, 0);
  const closes = new Date(opens);
  closes.setDate(closes.getDate() + 1);
  closes.setHours(8, 0, 0, 0);
  if (date >= opens && date < closes) {
    const hours = Math.max(1, Math.ceil((closes.getTime() - date.getTime()) / 3_600_000));
    return { open: true, label: `${hours}h left to lock in` };
  }
  const target = date >= closes ? new Date(opens.getTime() + 7 * 86_400_000) : opens;
  const days = Math.max(0, Math.ceil((target.getTime() - date.getTime()) / 86_400_000));
  return { open: false, label: days === 0 ? "Tonight at 8:00 p.m." : `Thursday in ${days}d` };
}
