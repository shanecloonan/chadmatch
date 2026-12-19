"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { MatchVideoCall } from "@/components/match-video-call";
import { Button, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { MATCH_COLUMNS, type DiscoverProfile, type MatchRow } from "@/lib/types";
import { matchExpired, matchWindowOpen } from "@/lib/match-window";
import { normalizeDiscover } from "@/lib/profile";
import { hardNavigate } from "@/lib/navigate";

function CallScreen() {
  const params = useParams<{ matchId: string }>();
  const { userId } = useAuth();
  const { t, report } = useCopyText();
  const [match, setMatch] = useState<MatchRow | null>(null);
  const [name, setName] = useState(t("nav.match"));
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!userId || !params.matchId) return;
    void (async () => {
      try {
        const supabase = createBrowserSupabase();
        await supabase.rpc("cm_expire_stale_matches");
        const [{ data: matchRow, error: matchError }, { data: related, error: relatedError }] = await Promise.all([
          supabase.from("cm_matches").select(MATCH_COLUMNS).eq("id", params.matchId).maybeSingle(),
          supabase.rpc("cm_get_related_profiles"),
        ]);
        if (matchError || relatedError) {
          setError(report(matchError || relatedError));
          return;
        }
        const current = matchRow as MatchRow | null;
        setMatch(current);
        if (current) {
          const otherId = current.user_a === userId ? current.user_b : current.user_a;
          const other = ((related ?? []) as DiscoverProfile[]).map(normalizeDiscover).find((item) => item.id === otherId);
          if (other?.display_name) setName(other.display_name);
        }
      } catch (cause) {
        setError(report(cause));
      } finally {
        setLoaded(true);
      }
    })();
  }, [params.matchId, report, userId]);

  if (!loaded) return <p className="p-4 text-sm text-muted"><Copy k="matches.call.connecting" /></p>;
  if (!match || !userId || matchExpired(match) || !matchWindowOpen(match)) {
    return (
      <div className="space-y-3 p-4">
        <Notice>{error ? <Shown text={error} /> : <Copy k="matches.call.expired" />}</Notice>
        <Button type="button" onClick={() => hardNavigate("/matches")}><Copy k="nav.back" /></Button>
      </div>
    );
  }
  return <MatchVideoCall matchId={match.id} userId={userId} partnerName={name} />;
}

export default function MatchCallPage() {
  return (
    <RequireProfile admitted>
      <div className="app-bg">
        <div className="app-frame">
          <CallScreen />
        </div>
      </div>
    </RequireProfile>
  );
}
