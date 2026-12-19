"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { CallRatingForm } from "@/components/call-rating-form";
import { Button, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { hardNavigate } from "@/lib/navigate";
import type { PendingCallRating } from "@/lib/types";

function RateScreen() {
  const params = useParams<{ matchId: string }>();
  const search = useSearchParams();
  const { pendingRating, refresh } = useAuth();
  const { t, report } = useCopyText();
  const [pending, setPending] = useState<PendingCallRating | null>(pendingRating);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const { data, error: pendingError } = await createBrowserSupabase().rpc("cm_get_pending_call_rating");
        if (pendingError) {
          setError(report(pendingError));
          return;
        }
        const row = (Array.isArray(data) ? data[0] : data) as PendingCallRating | null;
        setPending(row);
        await refresh();
      } catch (cause) {
        setError(report(cause));
      } finally {
        setLoaded(true);
      }
    })();
  }, [refresh, report]);

  const callId = pending?.call_id || search.get("call") || "";
  const partnerName = pending?.partner_name || t("nav.match");

  if (!loaded) return <p className="p-4 text-sm text-muted"><Copy k="nav.loading" /></p>;
  if (!pending || pending.match_id !== params.matchId || !callId) {
    return (
      <div className="space-y-3 p-4">
        <Notice>{error ? <Shown text={error} /> : <Copy k="matches.missing" />}</Notice>
        <Button type="button" onClick={() => hardNavigate("/matches")}><Copy k="nav.back" /></Button>
      </div>
    );
  }

  return <CallRatingForm callId={callId} partnerName={partnerName} />;
}

export default function MatchRatePage() {
  return (
    <RequireProfile admitted>
      <div className="app-bg">
        <div className="app-frame">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Suspense fallback={<p className="p-4 text-sm text-muted">Loading</p>}>
              <RateScreen />
            </Suspense>
          </div>
        </div>
      </div>
    </RequireProfile>
  );
}
