"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, Heart, X } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { AfterDarkSettings } from "@/components/after-dark-settings";
import { peoplesLine } from "@/components/after-dark-preview";
import { Portrait } from "@/components/portrait";
import { ThreeRatings } from "@/components/scores";
import { Button, Empty, Notice } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { ageFromYear, distanceLabel, formatScore, formatStature, formatWhen, personAgeLine } from "@/lib/format";
import { normalizeAfterDarkMatch, normalizeAfterDarkProfile } from "@/lib/profile";
import type { AfterDarkMatch, AfterDarkMessage, AfterDarkProfile } from "@/lib/types";

const TABS = [
  { id: "swipe", label: "dark.tab.discover" },
  { id: "rate", label: "dark.tab.rate" },
  { id: "matches", label: "dark.tab.matches" },
] as const;

const RADII = [
  { id: 10, label: "discover.radius.10" },
  { id: 25, label: "discover.radius.25" },
  { id: 50, label: "discover.radius.50" },
  { id: null, label: "discover.radius.any" },
] as const;

type Tab = (typeof TABS)[number]["id"];

function first<T>(data: T | T[] | null | undefined): T | null {
  if (!data) return null;
  return Array.isArray(data) ? data[0] ?? null : data;
}

export function AfterDarkBoard() {
  const { profile, userId } = useAuth();
  const { t, report } = useCopyText();
  const [tab, setTab] = useState<Tab>("swipe");
  const [radius, setRadius] = useState<number | null>(50);
  const [people, setPeople] = useState<AfterDarkProfile[]>([]);
  const [matches, setMatches] = useState<AfterDarkMatch[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [deckIndex, setDeckIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [celebration, setCelebration] = useState<{ id: string; alias: string } | null>(null);

  const loadPeople = useCallback(async () => {
    if (!userId || !profile?.after_dark_enabled || tab === "matches") return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcError } = await createBrowserSupabase().rpc("cm_get_after_dark_profiles", {
        p_mode: tab,
        p_limit: 30,
        p_max_miles: radius,
      });
      if (rpcError) setError(report(rpcError));
      setPeople(((data ?? []) as AfterDarkProfile[]).map(normalizeAfterDarkProfile));
      setDeckIndex(0);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setLoading(false);
    }
  }, [profile?.after_dark_enabled, radius, tab, userId]);

  const loadMatches = useCallback(async () => {
    if (!userId || !profile?.after_dark_enabled) return;
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const { data, error: rpcError } = await supabase.rpc("cm_get_after_dark_matches");
      if (rpcError) setError(report(rpcError));
      const rows = ((data ?? []) as AfterDarkMatch[]).map(normalizeAfterDarkMatch);
      setMatches(rows);
      const ids = rows.map((row) => row.match_id);
      const nextPreviews: Record<string, string> = {};
      if (ids.length) {
        const { data: messages, error: messageError } = await supabase
          .from("cm_after_dark_messages")
          .select("match_id, body, created_at")
          .in("match_id", ids)
          .order("created_at", { ascending: false });
        if (messageError) setError(report(messageError));
        for (const message of (messages ?? []) as Pick<AfterDarkMessage, "match_id" | "body">[]) {
          if (!nextPreviews[message.match_id]) nextPreviews[message.match_id] = message.body;
        }
      }
      setPreviews(nextPreviews);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setLoading(false);
    }
  }, [profile?.after_dark_enabled, userId]);

  useEffect(() => {
    if (!profile?.after_dark_enabled) return;
    if (tab === "matches") void loadMatches();
    else void loadPeople();
  }, [loadMatches, loadPeople, profile?.after_dark_enabled, tab]);

  useEffect(() => {
    if (!userId || !profile?.after_dark_enabled || tab !== "matches") return;
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel(`after-dark-list-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_after_dark_matches" }, () => void loadMatches())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "cm_after_dark_messages" }, () => void loadMatches())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadMatches, profile?.after_dark_enabled, tab, userId]);

  const refreshMatches = useCallback(() => {
    void loadMatches();
  }, [loadMatches]);

  async function swipe(person: AfterDarkProfile, direction: "like" | "pass") {
    if (!userId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data, error: swipeError } = await createBrowserSupabase().rpc("cm_after_dark_swipe", {
        p_target_id: person.id,
        p_direction: direction,
      });
      if (swipeError) {
        setError(report(swipeError));
        return;
      }
      const row = first(data as { matched: boolean; match_id: string | null } | { matched: boolean; match_id: string | null }[] | null);
      setDeckIndex((index) => index + 1);
      if (row?.matched && row.match_id) setCelebration({ id: row.match_id, alias: person.alias || t("nav.someone") });
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!profile?.after_dark_enabled) {
    return (
      <div className="space-y-4 px-4 py-4">
        <AfterDarkSettings variant="join" />
      </div>
    );
  }

  const card = people[deckIndex];
  const openMatch = matches.find((row) => row.match_id === openId) ?? null;

  return (
    <div className="space-y-4 px-4 py-4">
      <div className="rounded-3xl bg-[#161317] px-4 py-4 text-white">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55"><Copy k="dark.kicker" /></p>
        <h1 className="mt-1 font-serif text-4xl leading-none"><Copy k="dark.headline" /></h1>
        <p className="mt-2 text-sm leading-relaxed text-white/75"><Copy k="dark.lede" /></p>
        <a href="/profile" className="mt-3 inline-flex text-sm font-semibold text-pink-soft"><Copy k="dark.edit" /></a>
      </div>
      <div className="grid grid-cols-3 rounded-full bg-blush p-1">
        {TABS.map((item) => (
          <button key={item.id} type="button" onClick={() => { setOpenId(null); setTab(item.id); }} className={`h-10 rounded-full text-sm font-semibold ${tab === item.id ? "bg-white shadow-sm" : "text-muted"}`}><Copy k={item.label} /></button>
        ))}
      </div>
      {error ? <Notice><Shown text={error} /></Notice> : null}

      {tab !== "matches" ? (
        <div className="flex gap-2">
          {RADII.map((item) => (
            <button key={item.label} type="button" onClick={() => setRadius(item.id)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${radius === item.id ? "bg-pink text-white" : "bg-white ring-1 ring-black/10"}`}><Copy k={item.label} /></button>
          ))}
        </div>
      ) : null}

      {tab === "swipe" ? (
        card ? (
          <article className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_50px_rgba(22,19,23,0.16)] ring-1 ring-black/5">
            <div className="relative aspect-[3/4] bg-[#161317]">
              <Portrait path={card.after_dark_photo_path} alt={card.alias || t("dark.aliasFallback")} className="h-full w-full" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 text-white">
                <p className="text-xs font-bold uppercase tracking-wider text-white/80"><Resolved>{distanceLabel(card.distance_miles, card.city, card.region, t)}</Resolved></p>
                <h2 className="font-serif text-4xl">{card.alias || <Copy k="dark.aliasFallback" />} {ageFromYear(card.birth_year) ?? ""}</h2>
                <p className="text-sm font-semibold"><Resolved>{peoplesLine(card.after_dark_score, card.after_dark_vote_count, t)}</Resolved></p>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <p className="text-sm leading-relaxed text-body">{card.after_dark_headline || <Copy k="dark.emptyVibe" />}</p>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="ghost" onClick={() => void swipe(card, "pass")} disabled={busy}><X /> <Copy k="nav.pass" /></Button>
                <Button type="button" onClick={() => void swipe(card, "like")} disabled={busy}><Heart /> <Copy k="nav.like" /></Button>
              </div>
            </div>
          </article>
        ) : loading ? <p className="text-sm text-muted"><Copy k="dark.loadingDeck" /></p> : <Empty title={t("dark.emptyDeck.title")} body={t("dark.emptyDeck.body")} />
      ) : null}

      {tab === "rate" ? (
        loading ? <p className="text-sm text-muted"><Copy k="dark.loadingRate" /></p> : people.length ? (
          <div className="space-y-3">
            {people.map((person) => (
              <article key={person.id} className="space-y-3 rounded-3xl bg-white p-3 ring-1 ring-black/5">
                <Portrait path={person.after_dark_photo_path} alt={person.alias || t("dark.aliasFallback")} className="aspect-[3/4] w-full rounded-2xl" />
                <div>
                  <h2 className="font-serif text-3xl leading-none">{person.alias || <Copy k="dark.aliasFallback" />}</h2>
                  <p className="mt-1 text-sm text-muted"><Resolved>{personAgeLine(person, t)}</Resolved></p>
                  <p className="mt-2 text-sm font-semibold"><Resolved>{peoplesLine(person.after_dark_score, person.after_dark_vote_count, t)}</Resolved></p>
                  {person.after_dark_headline ? <p className="mt-2 text-sm leading-relaxed text-body">{person.after_dark_headline}</p> : null}
                </div>
                <AfterDarkRate
                  targetId={person.id}
                  initial={person.my_vote}
                  onRated={(result) => setPeople((rows) => rows.map((row) => row.id === person.id ? { ...row, ...result } : row))}
                />
              </article>
            ))}
          </div>
        ) : <Empty title={t("dark.emptyRate.title")} body={t("dark.emptyRate.body")} />
      ) : null}

      {tab === "matches" && openMatch ? (
        <AfterDarkChat
          match={openMatch}
          onBack={() => setOpenId(null)}
          onUpdated={refreshMatches}
        />
      ) : null}

      {tab === "matches" && openId && !openMatch ? <p className="text-sm text-muted"><Copy k="dark.opening" /></p> : null}

      {tab === "matches" && !openId ? (
        loading ? <p className="text-sm text-muted"><Copy k="dark.loadingMatches" /></p> : matches.length ? (
          <div className="space-y-2">
            {matches.map((match) => {
              const title = match.both_revealed ? match.revealed_display_name || match.alias || t("nav.match") : match.alias || t("dark.aliasFallback");
              const photo = match.both_revealed ? match.revealed_avatar_path : match.after_dark_photo_path;
              const status = t(match.both_revealed ? "dark.status.revealed" : match.my_revealed ? "dark.status.queued" : "dark.status.anon");
              return (
                <button key={match.match_id} type="button" onClick={() => setOpenId(match.match_id)} className="flex w-full gap-3 rounded-3xl bg-white p-3 text-left ring-1 ring-black/5">
                  <Portrait path={photo} alt={title} className="h-16 w-16 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="truncate font-serif text-2xl">{title}</h2>
                      <span className="text-xs text-muted"><Resolved>{formatWhen(match.created_at, t)}</Resolved></span>
                    </div>
                    <p className="truncate text-sm text-muted">{previews[match.match_id] || <Resolved>{status}</Resolved>}</p>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-pink"><Resolved>{status}</Resolved></p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : <Empty title={t("dark.emptyMatches.title")} body={t("dark.emptyMatches.body")} />
      ) : null}

      {celebration ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-6" role="dialog" aria-label={t("popup.match.aria")}>
          <div className="w-full max-w-sm rounded-[28px] bg-[#161317] p-6 text-center text-white">
            <h2 className="font-serif text-5xl"><Copy k="popup.dark.title" /></h2>
            <p className="mt-2 text-sm text-white/75"><Copy k="popup.dark.body" vars={{ name: celebration.alias }} /></p>
            <div className="mt-5 space-y-2">
              <Button type="button" className="w-full" onClick={() => { setTab("matches"); setOpenId(celebration.id); setCelebration(null); void loadMatches(); }}><Copy k="popup.dark.open" /></Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setCelebration(null)}><Copy k="popup.match.browse" /></Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AfterDarkRate({
  targetId,
  initial,
  onRated,
}: {
  targetId: string;
  initial?: number | null;
  onRated?: (result: { after_dark_score: number | null; after_dark_vote_count: number | null; my_vote: number | null }) => void;
}) {
  const { t, report } = useCopyText();
  const [value, setValue] = useState(initial ?? 7);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    setValue(initial ?? 7);
  }, [initial, targetId]);

  async function cast() {
    setBusy(true);
    setNote(null);
    setProblem(false);
    try {
      const score = Math.round(Math.min(10, Math.max(1, value)) * 10) / 10;
      const { data, error } = await createBrowserSupabase().rpc("cm_cast_after_dark_vote", { p_target_id: targetId, p_score: score });
      if (error) {
        setProblem(true);
        setNote(report(error));
        return;
      }
      const row = first(data as { after_dark_score: number | null; after_dark_vote_count: number | null } | { after_dark_score: number | null; after_dark_vote_count: number | null }[] | null);
      const peoples = row?.after_dark_score == null ? null : Number(row.after_dark_score);
      const count = row?.after_dark_vote_count == null ? null : Number(row.after_dark_vote_count);
      onRated?.({
        after_dark_score: peoples != null && Number.isFinite(peoples) ? peoples : null,
        after_dark_vote_count: count,
        my_vote: score,
      });
      setNote(peoplesLine(peoples, count, t));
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
        <span><Copy k="dark.rate.label" /></span>
        <span className="font-serif text-2xl leading-none">{value.toFixed(1)}</span>
      </div>
      <input aria-label={t("discover.rate.aria")} type="range" min={1} max={10} step={0.1} value={value} onChange={(event) => setValue(Number(event.target.value))} className="w-full accent-pink" />
      <Button type="button" className="w-full" onClick={() => void cast()} disabled={busy}>{busy ? <Copy k="nav.saving" /> : initial ? <Copy k="nav.updateRating" /> : <Copy k="nav.rate" />}</Button>
      {note ? <p className={`text-xs ${problem ? "text-rose-700" : "text-muted"}`}>{problem ? <Shown text={note} /> : <Resolved>{note}</Resolved>}</p> : null}
    </div>
  );
}

function AfterDarkChat({ match, onBack, onUpdated }: { match: AfterDarkMatch; onBack: () => void; onUpdated: () => void }) {
  const { userId } = useAuth();
  const { t, report } = useCopyText();
  const [messages, setMessages] = useState<AfterDarkMessage[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const alias = match.alias || t("dark.aliasFallback");
  const revealedName = match.revealed_display_name || alias;

  const load = useCallback(async () => {
    try {
      const { data, error: readError } = await createBrowserSupabase()
        .from("cm_after_dark_messages")
        .select("id, match_id, sender_id, body, created_at")
        .eq("match_id", match.match_id)
        .order("created_at");
      if (readError) {
        setError(report(readError));
        return;
      }
      setMessages((data ?? []) as AfterDarkMessage[]);
    } catch (cause) {
      setError(report(cause));
    }
  }, [match.match_id]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel(`after-dark-chat-${match.match_id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_after_dark_messages", filter: `match_id=eq.${match.match_id}` }, () => void load())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "cm_after_dark_matches", filter: `id=eq.${match.match_id}` }, () => onUpdated())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, match.match_id, onUpdated]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages.length]);

  async function send() {
    if (!userId) return;
    const text = body.trim();
    if (!text) return;
    if (text.length > 2000) {
      setError(t("dark.err.length"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: insertError } = await createBrowserSupabase().from("cm_after_dark_messages").insert({
        match_id: match.match_id,
        sender_id: userId,
        body: text,
      });
      if (insertError) {
        setError(report(insertError));
        return;
      }
      setBody("");
      await load();
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  async function reveal() {
    setBusy(true);
    setError(null);
    try {
      const { error: revealError } = await createBrowserSupabase().rpc("cm_toggle_after_dark_reveal", { p_match_id: match.match_id });
      if (revealError) {
        setError(report(revealError));
        return;
      }
      onUpdated();
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button type="button" aria-label={t("dark.backMatches")} onClick={onBack}><ChevronLeft /></button>
        <h2 className="font-serif text-3xl leading-none">{match.both_revealed ? revealedName : alias}</h2>
      </div>
      <article className="overflow-hidden rounded-3xl bg-[#161317] text-white">
        <div className="flex gap-3 p-3">
          <Portrait path={match.both_revealed ? match.revealed_avatar_path : match.after_dark_photo_path} alt={match.both_revealed ? revealedName : alias} className="h-20 w-16 rounded-2xl" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">{match.both_revealed ? <Copy k="dark.card.face" /> : <Copy k="dark.card.anon" />}</p>
            <p className="font-serif text-2xl leading-none">{match.both_revealed ? revealedName : alias}</p>
            <p className="mt-1 text-xs text-white/70"><Resolved>{personAgeLine(match, t)}</Resolved></p>
            <p className="mt-1 text-xs font-semibold"><Resolved>{peoplesLine(match.after_dark_score, match.after_dark_vote_count, t)}</Resolved></p>
          </div>
        </div>
        {match.after_dark_headline && !match.both_revealed ? <p className="px-3 pb-3 text-sm text-white/80">{match.after_dark_headline}</p> : null}
      </article>

      {match.both_revealed ? (
        <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
          <Portrait path={match.revealed_avatar_path} alt={revealedName} className="aspect-[3/4] w-full" />
          <div className="space-y-2 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-pink"><Copy k="dark.unlocked" /></p>
            <h3 className="font-serif text-4xl leading-none">{revealedName}</h3>
            {formatStature(match.revealed_height_cm, match.revealed_weight_lbs, t) ? <p className="text-sm font-semibold"><Resolved>{formatStature(match.revealed_height_cm, match.revealed_weight_lbs, t)}</Resolved></p> : null}
            {match.revealed_bio ? <p className="text-sm leading-relaxed text-body">{match.revealed_bio}</p> : null}
            {match.revealed_peoples_score == null && match.revealed_post_call_score == null ? (
              <p className="text-xs text-muted"><Copy k="dark.hiddenScore" /></p>
            ) : (
              <ThreeRatings
                membersScore={match.revealed_peoples_score}
                membersCount={match.revealed_peoples_vote_count}
                publicScore={match.revealed_public_score}
                publicCount={match.revealed_public_vote_count}
                publicOptIn={match.revealed_public_feed_opt_in}
                postCallScore={match.revealed_post_call_score}
                postCallCount={match.revealed_post_call_vote_count}
                visibility="public"
              />
            )}
          </div>
        </section>
      ) : match.my_revealed ? (
        <p className="rounded-2xl bg-amber-50 px-3 py-3 text-sm font-semibold text-amber-950"><Copy k="dark.queuedNote" /></p>
      ) : (
        <Button type="button" className="w-full" disabled={busy} onClick={() => void reveal()}><Copy k="dark.reveal" /></Button>
      )}

      <div ref={scroller} className="max-h-[46dvh] space-y-2 overflow-y-auto">
        {messages.map((message) => {
          const own = message.sender_id === userId;
          return (
            <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-3xl px-3 py-2 ${own ? "rounded-br-md bg-pink text-white" : "rounded-bl-md bg-blush text-ink"}`}>
                <p className="whitespace-pre-wrap text-sm">{message.body}</p>
                <p className={`mt-1 text-[11px] ${own ? "text-white/80" : "text-muted"}`}><Resolved>{formatWhen(message.created_at, t)}</Resolved></p>
              </div>
            </div>
          );
        })}
      </div>
      {error ? <p className="text-xs text-rose-700"><Shown text={error} /></p> : null}
      <div className="flex items-center gap-2">
        <input
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={2000}
          placeholder={t("dark.messagePlaceholder")}
          className="h-12 flex-1 rounded-full border border-line px-4 text-ink outline-none"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void send();
            }
          }}
        />
        <Button type="button" onClick={() => void send()} disabled={busy || !body.trim()}><Copy k="nav.send" /></Button>
      </div>
    </div>
  );
}
