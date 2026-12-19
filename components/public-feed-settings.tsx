"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { PublicFeedBadge } from "@/components/public-feed-badge";
import { Button, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { formatScore } from "@/lib/format";

export function PublicFeedSettings({ compact = false }: { compact?: boolean }) {
  const { profile, refresh } = useAuth();
  const { report } = useCopyText();
  const [optIn, setOptIn] = useState(Boolean(profile?.public_feed_opt_in));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOptIn(Boolean(profile?.public_feed_opt_in));
  }, [profile?.public_feed_opt_in]);

  async function toggle(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      const { error: rpcError } = await createBrowserSupabase().rpc("cm_set_public_feed_opt_in", { p_opt_in: next });
      if (rpcError) {
        setError(report(rpcError));
        return;
      }
      setOptIn(next);
      await refresh();
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  const votes = profile?.public_vote_count ?? 0;
  const score = formatScore(profile?.public_score);

  return (
    <section className={`space-y-3 rounded-3xl ${compact ? "bg-blush p-4" : "bg-white p-4 ring-1 ring-black/5"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k="feed.settings.kicker" /></p>
          <h2 className="mt-1 font-serif text-3xl leading-none"><Copy k="feed.settings.title" /></h2>
        </div>
        <PublicFeedBadge optedIn={optIn} score={profile?.public_score ?? null} votes={votes} />
      </div>
      <p className="text-sm leading-relaxed text-body"><Copy k="feed.settings.body" /></p>
      <p className="text-xs leading-relaxed text-muted"><Copy k="feed.settings.separate" /></p>
      {optIn ? (
        <p className="text-sm font-semibold">
          {score && votes > 0
            ? <Copy k="feed.settings.score" vars={{ score, count: votes }} />
            : <Copy k="feed.settings.noVotes" />}
        </p>
      ) : null}
      {error ? <Notice><Shown text={error} /></Notice> : null}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant={optIn ? "ghost" : "soft"} disabled={busy || !optIn} onClick={() => void toggle(false)}>
          <Copy k="feed.settings.optOut" />
        </Button>
        <Button type="button" disabled={busy || optIn} onClick={() => void toggle(true)}>
          <Copy k="feed.settings.optIn" />
        </Button>
      </div>
      {optIn ? (
        <a href="/rate" className="btn btn-ghost w-full"><Copy k="feed.settings.openFeed" /></a>
      ) : null}
    </section>
  );
}
