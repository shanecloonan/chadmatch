"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { Lounge } from "@/components/lounge";
import { Portrait } from "@/components/portrait";
import { BodyStats, ThreeRatings } from "@/components/scores";
import { Empty, Notice } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { formatDuration, formatWhen, personAgeLine } from "@/lib/format";
import { matchWindowOpen, remainingCallWindowMs, videoCallCompleted } from "@/lib/match-window";
import { modeLabel } from "@/lib/site-copy";
import { normalizeDiscover } from "@/lib/profile";
import { MATCH_COLUMNS, type DiscoverProfile, type MatchRow, type MessageRow } from "@/lib/types";

function MatchesScreen() {
  const { userId } = useAuth();
  const { t, report } = useCopyText();
  const [tab, setTab] = useState<"dms" | "lounge">("dms");
  const [rows, setRows] = useState<{ match: MatchRow; person: DiscoverProfile | null; preview: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const supabase = createBrowserSupabase();
      await supabase.rpc("cm_expire_stale_matches");
      const [{ data: matches, error: matchError }, { data: people, error: peopleError }] = await Promise.all([
        supabase.from("cm_matches").select(MATCH_COLUMNS).eq("status", "active").order("created_at", { ascending: false }),
        supabase.rpc("cm_get_related_profiles"),
      ]);
      if (matchError || peopleError) {
        setError(report(matchError || peopleError));
        return;
      }
      const list = ((matches ?? []) as MatchRow[]).filter((match) => matchWindowOpen(match));
      const directory = new Map(((people ?? []) as DiscoverProfile[]).map((person) => [person.id, normalizeDiscover(person)]));
      const ids = list.map((match) => match.id);
      const previews = new Map<string, string>();
      if (ids.length) {
        const { data: messages, error: messageError } = await supabase.from("cm_messages").select("match_id, body, image_path, created_at").in("match_id", ids).order("created_at", { ascending: false });
        if (messageError) {
          setError(report(messageError));
          return;
        }
        for (const message of (messages ?? []) as Pick<MessageRow, "match_id" | "body" | "image_path" | "created_at">[]) {
          if (!previews.has(message.match_id)) previews.set(message.match_id, message.body?.trim() || (message.image_path ? t("nav.photo") : ""));
        }
      }
      setError(null);
      setRows(list.map((match) => {
        const other = match.user_a === userId ? match.user_b : match.user_a;
        return { match, person: directory.get(other) ?? null, preview: previews.get(match.id) || t("matches.sayHello") };
      }));
    } catch (cause) {
      setError(report(cause));
    }
  }, [t, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!userId) return;
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel("match-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_matches" }, () => void load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "cm_messages" }, () => void load())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load, userId]);

  return (
    <AppShell title={tab === "dms" ? t("matches.title") : t("matches.loungeTitle")}>
      <div className="px-4 pt-3">
        <div className="grid grid-cols-2 rounded-full bg-blush p-1">
          {(["dms", "lounge"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={`h-10 rounded-full text-sm font-semibold ${tab === item ? "bg-white shadow-sm" : "text-muted"}`}>{item === "dms" ? <Copy k="matches.dms" /> : <Copy k="matches.lounge" />}</button>
          ))}
        </div>
      </div>
      {tab === "lounge" ? <Lounge /> : (
        <div className="space-y-2 px-4 py-3">
          {error ? <Notice><Shown text={error} /></Notice> : null}
          {rows.length ? rows.map(({ match, person, preview }) => (
            <a key={match.id} href={`/matches/${match.id}`} className="flex gap-3 rounded-3xl bg-white p-3 ring-1 ring-black/5">
              <Portrait path={person?.avatar_path} alt={person?.display_name || t("nav.match")} className="h-16 w-16 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="truncate font-serif text-2xl">{person?.display_name || <Copy k="nav.match" />}</h2>
                  <span className="text-xs text-muted"><Resolved>{formatWhen(match.created_at, t)}</Resolved></span>
                </div>
                <p className="truncate text-sm text-muted"><Shown text={preview} /></p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="chip"><Resolved>{modeLabel(match.mode, t)}</Resolved></span>
                  {person ? <span className="text-xs text-muted"><Resolved>{personAgeLine(person, t)}</Resolved></span> : null}
                </div>
                {person ? <div className="mt-2"><BodyStats height={person.height_cm} weight={person.weight_lbs} /></div> : null}
                {person ? (
                  <div className="mt-2">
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
                  </div>
                ) : null}
                <p className="mt-2 text-xs font-semibold text-pink">
                  {videoCallCompleted(match) ? <Copy k="matches.call.done" /> : <Copy k="matches.call.window" vars={{ duration: formatDuration(remainingCallWindowMs(match)) }} />}
                </p>
              </div>
            </a>
          )) : <Empty title={t("matches.empty.title")} body={t("matches.empty.body")} />}
        </div>
      )}
    </AppShell>
  );
}

export default function MatchesPage() {
  return <RequireProfile admitted><MatchesScreen /></RequireProfile>;
}
