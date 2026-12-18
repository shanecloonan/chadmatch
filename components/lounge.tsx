"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, Reply } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase";
import { formatWhen } from "@/lib/format";
import type { LoungeMessage, ReactionRow } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { Portrait } from "@/components/portrait";
import { Button } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";

export function Lounge() {
  const { userId, profile } = useAuth();
  const { t, report } = useCopyText();
  const [messages, setMessages] = useState<LoungeMessage[]>([]);
  const [reactions, setReactions] = useState<ReactionRow[]>([]);
  const [online, setOnline] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [reply, setReply] = useState<LoungeMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);

  const load = useCallback(async () => {
    try {
      const supabase = createBrowserSupabase();
      const { data, error: feedError } = await supabase.rpc("cm_get_lounge_feed", { p_limit: 60 });
      if (feedError) {
        setError(report(feedError));
        return;
      }
      const feed = ((data ?? []) as LoungeMessage[]).slice().sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
      setMessages(feed);
      const ids = feed.map((item) => item.id);
      if (!ids.length) {
        setReactions([]);
        return;
      }
      const { data: hearts, error: heartError } = await supabase.from("cm_lounge_reactions").select("id, message_id, user_id, emoji, created_at").in("message_id", ids);
      if (heartError) {
        setError(report(heartError));
        return;
      }
      setReactions((hearts ?? []) as ReactionRow[]);
    } catch (cause) {
      setError(report(cause));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!userId) return;
    const supabase = createBrowserSupabase();
    let timer: number | undefined;
    const channel = supabase.channel("lounge-room", { config: { presence: { key: userId } } });
    channel
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_lounge_messages" }, () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void load(), 180);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_lounge_reactions" }, () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void load(), 180);
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<string, { name?: string }[]>;
        setOnline(Object.values(state).flat().map((item) => item.name || t("nav.member")));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ name: profile?.display_name || t("nav.member"), city: profile?.city });
      });
    return () => {
      window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [load, profile?.city, profile?.display_name, userId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages.length]);

  async function send() {
    const text = body.trim();
    if (!text || !userId || sending) return;
    setSending(true);
    setError(null);
    try {
      const { error: insertError } = await createBrowserSupabase().from("cm_lounge_messages").insert({
        sender_id: userId,
        body: text.slice(0, 1000),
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
      setSending(false);
    }
  }

  async function toggleHeart(messageId: string) {
    if (!userId) return;
    try {
      const supabase = createBrowserSupabase();
      const mine = reactions.find((item) => item.message_id === messageId && item.user_id === userId && item.emoji === "heart");
      if (mine) {
        const { error: deleteError } = await supabase.from("cm_lounge_reactions").delete().eq("id", mine.id);
        if (deleteError) {
          setError(report(deleteError));
          return;
        }
      } else {
        const { error: insertError } = await supabase.from("cm_lounge_reactions").insert({ message_id: messageId, user_id: userId, emoji: "heart" });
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

  return (
    <div className="flex h-full min-h-[70dvh] flex-col">
      <p className="px-4 pb-2 text-xs font-semibold text-muted">{online.length ? <Copy k="lounge.online" vars={{ count: online.length, names: online.slice(0, 3).join(", ") }} /> : <Copy k="lounge.quiet" />}</p>
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 pb-3">
        {messages.map((message) => {
          const hearts = reactions.filter((item) => item.message_id === message.id && item.emoji === "heart");
          const mine = hearts.some((item) => item.user_id === userId);
          const quoted = messages.find((item) => item.id === message.reply_to_id);
          return (
            <article key={message.id} className="flex gap-2" onDoubleClick={() => void toggleHeart(message.id)} onTouchEnd={() => {
              const now = Date.now();
              if (now - lastTap.current < 280) void toggleHeart(message.id);
              lastTap.current = now;
            }}>
              <Portrait path={message.sender_avatar_path} alt={message.sender_name || t("nav.member")} className="h-10 w-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-semibold">{message.sender_name || <Copy k="nav.member" />}</span>
                  <span className="text-muted"> · {message.sender_city || <Copy k="shared.somewhere" />} · <Resolved>{formatWhen(message.created_at, t)}</Resolved></span>
                </p>
                <div className="mt-1 rounded-2xl rounded-tl-md bg-blush px-3 py-2">
                  {quoted ? <p className="mb-1 border-l-2 border-pink pl-2 text-xs text-muted"><Copy k="lounge.quote" vars={{ name: quoted.sender_name || t("nav.member"), body: quoted.body }} /></p> : null}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.body}</p>
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-muted">
                  <button type="button" className={mine ? "text-pink" : ""} onClick={() => void toggleHeart(message.id)} aria-label={t("nav.heart")}>
                    <Heart size={14} className="inline" fill={mine ? "currentColor" : "none"} /> {hearts.length || ""}
                  </button>
                  <button type="button" onClick={() => setReply(message)}><Reply size={14} className="inline" /> <Copy k="nav.reply" /></button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="space-y-2 border-t border-black/5 px-3 py-3">
        {reply ? (
          <div className="flex items-center justify-between rounded-xl bg-blush px-3 py-2 text-xs">
            <span className="truncate"><Copy k="lounge.replying" vars={{ name: reply.sender_name || t("nav.member"), body: reply.body }} /></span>
            <button type="button" onClick={() => setReply(null)} aria-label={t("lounge.cancelReply")}>×</button>
          </div>
        ) : null}
        {error ? <p className="text-xs text-rose-700"><Shown text={error} /></p> : null}
        <div className="flex gap-2">
          <input value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} placeholder={t("lounge.placeholder")} className="h-12 flex-1 rounded-full border border-line px-4 outline-none" onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }} />
          <Button type="button" onClick={() => void send()} disabled={sending || !body.trim()}><Copy k="nav.send" /></Button>
        </div>
      </div>
    </div>
  );
}
