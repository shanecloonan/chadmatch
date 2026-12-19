"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { hardNavigate } from "@/lib/navigate";
import { ChevronLeft, Heart, ImagePlus, Reply, Video } from "lucide-react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { Portrait } from "@/components/portrait";
import { BodyStats, ThreeRatings, VerifiedBadge } from "@/components/scores";
import { RateControl } from "@/components/rate-control";
import { Button, Notice } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { signedUrl } from "@/lib/storage";
import { formatDuration, formatWhen } from "@/lib/format";
import { matchExpired, matchWindowOpen, remainingCallWindowMs, videoCallCompleted } from "@/lib/match-window";
import { modeLabel } from "@/lib/site-copy";
import { normalizeDiscover } from "@/lib/profile";
import { MATCH_COLUMNS, type DiscoverProfile, type MatchRow, type MessageRow, type ReactionRow } from "@/lib/types";

function ChatScreen() {
  const params = useParams<{ matchId: string }>();
  const matchId = params.matchId;
  const { userId } = useAuth();
  const { t, report } = useCopyText();
  const [match, setMatch] = useState<MatchRow | null>(null);
  const [person, setPerson] = useState<DiscoverProfile | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [reactions, setReactions] = useState<ReactionRow[]>([]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [body, setBody] = useState("");
  const [reply, setReply] = useState<MessageRow | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(Date.now());
  const scroller = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);

  const load = useCallback(async () => {
    if (!userId || !matchId) {
      setLoaded(true);
      return;
    }
    try {
      const supabase = createBrowserSupabase();
      await supabase.rpc("cm_expire_stale_matches");
      const [{ data: matchRow, error: matchError }, { data: related, error: relatedError }, { data: messageRows, error: messageError }] = await Promise.all([
        supabase.from("cm_matches").select(MATCH_COLUMNS).eq("id", matchId).maybeSingle(),
        supabase.rpc("cm_get_related_profiles"),
        supabase.from("cm_messages").select("id, match_id, sender_id, body, image_path, reply_to_id, created_at").eq("match_id", matchId).order("created_at"),
      ]);
      if (matchError || relatedError || messageError) {
        setError(report(matchError || relatedError || messageError));
        return;
      }
      const current = matchRow as MatchRow | null;
      setMatch(current);
      if (!current || !matchWindowOpen(current)) return;
      const otherId = current.user_a === userId ? current.user_b : current.user_a;
      const other = ((related ?? []) as DiscoverProfile[]).map(normalizeDiscover).find((item) => item.id === otherId) ?? null;
      setPerson(other);
      const list = (messageRows ?? []) as MessageRow[];
      setMessages(list);
      const ids = list.map((item) => item.id);
      if (ids.length) {
        const { data: hearts, error: heartError } = await supabase.from("cm_message_reactions").select("id, message_id, user_id, emoji, created_at").in("message_id", ids);
        if (heartError) {
          setError(report(heartError));
          return;
        }
        setReactions((hearts ?? []) as ReactionRow[]);
      } else setReactions([]);
      const nextImages: Record<string, string> = {};
      await Promise.all(list.filter((item) => item.image_path).map(async (item) => {
        const url = await signedUrl("cm-chat-media", item.image_path);
        if (url && item.image_path) nextImages[item.image_path] = url;
      }));
      setImages(nextImages);
      setError(null);
    } catch (cause) {
      setError(report(cause));
    } finally {
      setLoaded(true);
    }
  }, [matchId, report, userId]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!matchId) return;
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel(`chat-${matchId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_messages", filter: `match_id=eq.${matchId}` }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_message_reactions" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_match_calls", filter: `match_id=eq.${matchId}` }, () => void load())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, matchId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages.length]);

  async function send(file?: File) {
    if (!userId || !matchId || busy) return;
    const text = body.trim();
    if (!text && !file) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      let imagePath: string | null = null;
      if (file) {
        if (file.size > 10 * 1024 * 1024) {
          setError(t("matches.photoLimit"));
          return;
        }
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/gif" ? "gif" : file.type.includes("heic") ? "heic" : "jpg";
        imagePath = `${matchId}/${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("cm-chat-media").upload(imagePath, file, { contentType: file.type || "image/jpeg" });
        if (uploadError) {
          setError(report(uploadError));
          return;
        }
      }
      const { error: insertError } = await supabase.from("cm_messages").insert({
        match_id: matchId,
        sender_id: userId,
        body: text || null,
        image_path: imagePath,
        reply_to_id: reply?.id ?? null,
      });
      if (insertError) {
        setError(report(insertError));
        return;
      }
      setBody("");
      setReply(null);
      await load();
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  async function toggleHeart(messageId: string) {
    if (!userId) return;
    try {
      const supabase = createBrowserSupabase();
      const mine = reactions.find((item) => item.message_id === messageId && item.user_id === userId && item.emoji === "heart");
      if (mine) {
        const { error: deleteError } = await supabase.from("cm_message_reactions").delete().eq("id", mine.id);
        if (deleteError) {
          setError(report(deleteError));
          return;
        }
      } else {
        const { error: insertError } = await supabase.from("cm_message_reactions").insert({ message_id: messageId, user_id: userId, emoji: "heart" });
        if (insertError) {
          setError(report(insertError));
          return;
        }
      }
      await load();
    } catch (cause) {
      setError(report(cause));
    }
  }

  async function unmatch() {
    if (!matchId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error: updateError } = await createBrowserSupabase().rpc("cm_unmatch", { p_match_id: matchId });
      if (updateError) {
        setError(report(updateError));
        return;
      }
      hardNavigate("/matches");
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) {
    return <AppShell title={t("matches.chatTitle")}><p className="p-4 text-sm text-muted"><Copy k="matches.opening" /></p></AppShell>;
  }
  if (!match || matchExpired(match, now) || !matchWindowOpen(match, now)) {
    return (
      <AppShell title={t("matches.chatTitle")}>
        <div className="space-y-3 p-4">
          <Notice>{error ? <Shown text={error} /> : match && matchExpired(match, now) ? <Copy k="matches.call.expired" /> : <Copy k="matches.missing" />}</Notice>
          <Button type="button" onClick={() => { setLoaded(false); void load(); }}><Copy k="nav.tryAgain" /></Button>
        </div>
      </AppShell>
    );
  }

  const mine = (id: string) => messages.find((item) => item.id === id);
  const remaining = remainingCallWindowMs(match, now);
  const completed = videoCallCompleted(match);

  return (
    <AppShell
      title={person?.display_name || t("nav.match")}
      header={<button type="button" className="text-sm font-semibold text-rose-700" onClick={() => void unmatch()}><Copy k="matches.unmatch" /></button>}
    >
      <div className="flex h-full flex-col">
        <div className="space-y-2 border-b border-black/5 px-4 py-3">
          <div className="flex items-center gap-3">
            <a href="/matches" aria-label={t("nav.back")}><ChevronLeft /></a>
            <Portrait path={person?.avatar_path} alt="" className="h-12 w-12 rounded-full" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-2xl leading-none">{person?.display_name}</p>
              <p className="text-xs capitalize text-muted"><Copy k="matches.modeLine" vars={{ mode: modeLabel(match.mode, t) }} /></p>
            </div>
          </div>
          {person ? <BodyStats height={person.height_cm} weight={person.weight_lbs} /> : null}
          <div className="flex flex-wrap gap-2">
            <VerifiedBadge />
          </div>
          {person ? (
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
          ) : null}
          {person ? <RateControl targetId={person.id} initial={person.my_vote} /> : null}
          <div className="rounded-2xl bg-blush px-3 py-3">
            <p className="text-sm font-semibold">
              {completed ? <Copy k="matches.call.done" /> : <Copy k="matches.call.window" vars={{ duration: formatDuration(remaining) }} />}
            </p>
            {!completed ? <p className="mt-1 text-xs leading-relaxed text-muted"><Copy k="matches.call.need" /></p> : null}
            <Button type="button" className="mt-3 w-full" onClick={() => hardNavigate(`/matches/${match.id}/call`)}>
              <Video size={16} /> <Copy k="matches.call.start" />
            </Button>
          </div>
        </div>
        <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
          {messages.map((message) => {
            const own = message.sender_id === userId;
            const hearts = reactions.filter((item) => item.message_id === message.id && item.emoji === "heart");
            const liked = hearts.some((item) => item.user_id === userId);
            const quoted = message.reply_to_id ? mine(message.reply_to_id) : null;
            return (
              <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`} onDoubleClick={() => void toggleHeart(message.id)} onTouchEnd={() => {
                const nowTap = Date.now();
                if (nowTap - lastTap.current < 280) void toggleHeart(message.id);
                lastTap.current = nowTap;
              }}>
                <div className={`max-w-[80%] rounded-3xl px-3 py-2 ${own ? "rounded-br-md bg-pink text-white" : "rounded-bl-md bg-blush text-ink"}`}>
                  {quoted ? <p className={`mb-1 border-l-2 pl-2 text-xs ${own ? "border-white/70" : "border-pink"}`}>{quoted.body || <Copy k="nav.photo" />}</p> : null}
                  {message.image_path && images[message.image_path] ? (
                    <button type="button" onClick={() => setZoom(images[message.image_path!])}><img src={images[message.image_path]} alt={t("popup.photo.shared")} className="mb-1 max-h-64 rounded-2xl" /></button>
                  ) : null}
                  {message.body ? <p className="whitespace-pre-wrap text-sm">{message.body}</p> : null}
                  <div className={`mt-1 flex items-center gap-2 text-[11px] ${own ? "text-white/80" : "text-muted"}`}>
                    <span><Resolved>{formatWhen(message.created_at, t)}</Resolved></span>
                    <button type="button" aria-label={t("nav.heart")} onClick={() => void toggleHeart(message.id)}><Heart size={12} className="inline" fill={liked ? "currentColor" : "none"} /> {hearts.length || ""}</button>
                    <button type="button" onClick={() => setReply(message)}><Reply size={12} className="inline" /> <Copy k="nav.reply" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="space-y-2 border-t border-black/5 px-3 py-3">
          {reply ? <div className="flex justify-between rounded-xl bg-blush px-3 py-2 text-xs"><span className="truncate">{reply.body || <Copy k="nav.photo" />}</span><button type="button" onClick={() => setReply(null)}>×</button></div> : null}
          {error ? <p className="text-xs text-rose-700"><Shown text={error} /></p> : null}
          <div className="flex items-center gap-2">
            <label className="grid h-12 w-12 place-items-center rounded-full bg-blush" aria-label={t("matches.sendPhoto")}>
              <ImagePlus size={18} />
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic" className="sr-only" onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void send(file);
              }} />
            </label>
            <input value={body} onChange={(event) => setBody(event.target.value)} maxLength={4000} placeholder={t("matches.placeholder")} className="h-12 flex-1 rounded-full border border-line px-4 outline-none" onKeyDown={(event) => {
              if (event.key === "Enter") { event.preventDefault(); void send(); }
            }} />
            <Button type="button" onClick={() => void send()} disabled={busy || !body.trim()}><Copy k="nav.send" /></Button>
          </div>
        </div>
      </div>
      {zoom ? <button type="button" className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={() => setZoom(null)}><img src={zoom} alt={t("popup.photo.full")} className="max-h-full max-w-full rounded-2xl" /></button> : null}
    </AppShell>
  );
}

export default function MatchChatPage() {
  return <RequireProfile admitted><ChatScreen /></RequireProfile>;
}
