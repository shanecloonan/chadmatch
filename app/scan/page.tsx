"use client";

import { useEffect, useState } from "react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { InitialRatingField, roundScore } from "@/components/initial-rating";
import { LiveVideoCheck, type LiveCapture } from "@/components/live-video-check";
import { LiveVideoLockCard, LiveVideoLockNotice } from "@/components/live-video-lock";
import { Logo } from "@/components/logo";
import { Button, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { preloadFaceDetector } from "@/lib/face-detector";
import { createBrowserSupabase } from "@/lib/supabase";
import { formatDuration, formatScore } from "@/lib/format";
import { extensionFor, liveVideoLock, liveVideoLockErrorText } from "@/lib/live-video";
import { isAdmitted } from "@/lib/profile";

function ScanScreen() {
  const { profile, userId, refresh } = useAuth();
  const { t, report } = useCopyText();
  const needsInitial = profile?.initial_self_score == null;
  const lock = liveVideoLock(profile);
  const [phase, setPhase] = useState<"intro" | "camera">("intro");
  const [initial, setInitial] = useState(profile?.initial_self_score ?? 6.5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverLockMessage, setServerLockMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.initial_self_score != null) setInitial(profile.initial_self_score);
  }, [profile?.initial_self_score]);

  useEffect(() => {
    preloadFaceDetector();
  }, []);

  async function finish(capture: LiveCapture) {
    if (!userId || busy) return;
    if (liveVideoLock(profile)) {
      setPhase("intro");
      setError(null);
      return;
    }
    setBusy(true);
    setError(null);
    setServerLockMessage(null);
    const stamp = Date.now();
    const videoPath = `${userId}/live-video-${stamp}.${extensionFor(capture.contentType)}`;
    const posterPath = capture.poster ? `${userId}/poster-${stamp}.jpg` : null;
    const uploaded: string[] = [];
    try {
      const supabase = createBrowserSupabase();
      const jobs: { path: string; result: Promise<{ error: { message: string } | null }> }[] = [
        {
          path: videoPath,
          result: supabase.storage.from("cm-scans").upload(videoPath, capture.video, {
            contentType: capture.contentType,
            upsert: false,
          }),
        },
      ];
      if (posterPath && capture.poster) {
        jobs.push({
          path: posterPath,
          result: supabase.storage.from("cm-scans").upload(posterPath, capture.poster, {
            contentType: "image/jpeg",
            upsert: false,
          }),
        });
      }
      const results = await Promise.all(jobs.map((job) => job.result));
      const failed = results.findIndex((result) => result.error);
      if (failed >= 0) {
        const stored = jobs.filter((_, index) => !results[index]?.error).map((job) => job.path);
        if (stored.length) await supabase.storage.from("cm-scans").remove(stored);
        setError(report(results[failed]?.error));
        return;
      }
      uploaded.push(...jobs.map((job) => job.path));
      const { error: rpcError } = await supabase.rpc("cm_submit_live_video", {
        p_video_path: videoPath,
        p_poster_path: posterPath,
        p_duration_sec: capture.durationSec,
        p_initial_score: needsInitial ? roundScore(initial) : null,
      });
      if (rpcError) {
        const lockText = liveVideoLockErrorText(rpcError);
        try {
          await supabase.storage.from("cm-scans").remove(uploaded);
        } catch {
          // A failed cleanup must not hide the lock rejection.
        }
        if (lockText) {
          setServerLockMessage(lockText);
          setError(null);
          setPhase("intro");
          try {
            await refresh();
          } catch {
            // The server message still explains the lock if the profile refresh fails.
          }
          return;
        }
        setError(report(rpcError));
        return;
      }
      window.location.assign("/discover");
    } catch (cause) {
      if (uploaded.length) {
        try {
          await createBrowserSupabase().storage.from("cm-scans").remove(uploaded);
        } catch {
          // The lock or upload error still has to reach the screen if cleanup fails.
        }
      }
      const lockText = liveVideoLockErrorText(cause);
      if (lockText) {
        setServerLockMessage(lockText);
        setError(null);
        setPhase("intro");
        try {
          await refresh();
        } catch {
          // The server message still explains the lock if the profile refresh fails.
        }
      } else {
        setError(report(cause));
      }
    } finally {
      setBusy(false);
    }
  }

  const expires = profile?.scan_expires_at;
  const expiresIn = expires ? new Date(expires).getTime() - Date.now() : 0;
  const admitted = isAdmitted(profile);
  const blocked = Boolean(lock) || Boolean(serverLockMessage);
  const you = profile?.display_name || t("nav.you");

  return (
    <AppShell title={t("scan.title")}>
      {phase === "camera" && !blocked ? (
        <LiveVideoCheck
          notice={error}
          busy={busy}
          showInitial={needsInitial}
          initialScore={initial}
          onInitialScore={setInitial}
          onCancel={() => {
            if (!busy) setPhase("intro");
          }}
          onSubmit={(capture) => void finish(capture)}
        />
      ) : (
        <div className="space-y-4 px-4 py-5">
          {error ? <Notice><Shown text={error} /></Notice> : null}
          {blocked ? (
            <LiveVideoLockCard
              lock={lock}
              message={serverLockMessage}
              videoPath={profile?.scan_video_path}
              posterPath={profile?.avatar_path}
              alt={you}
            />
          ) : (
            <section className="space-y-3">
              <Logo alt={t("meta.logoAlt")} className="h-14 w-14 rounded-full object-cover" />
              <h1 className="font-serif text-5xl leading-none"><Copy k="scan.headline" /></h1>
              <p className="text-sm leading-relaxed text-body">
                <Copy k="scan.lede" />
              </p>
              {admitted ? (
                <p className="text-sm font-semibold">
                  {expiresIn > 0 ? <Copy k="scan.current" vars={{ duration: formatDuration(expiresIn) }} /> : <Copy k="scan.refresh" />}
                </p>
              ) : profile?.scan_video_path ? (
                <p className="text-sm font-semibold"><Copy k="scan.refresh" /></p>
              ) : (
                <p className="text-sm font-semibold"><Copy k="scan.admits" /></p>
              )}
              {needsInitial ? (
                <InitialRatingField value={initial} onChange={setInitial} />
              ) : (
                <p className="text-sm leading-relaxed text-body">
                  <Copy k="scan.starting" vars={{ score: formatScore(profile?.initial_self_score) ?? "" }} />
                </p>
              )}
              <LiveVideoLockNotice id="live-video-lock-intro" />
              <Button type="button" className="w-full" aria-describedby="live-video-lock-intro" onClick={() => { setError(null); setServerLockMessage(null); setPhase("camera"); }}>
                {profile?.scan_video_path ? <Copy k="scan.rerecord" /> : <Copy k="scan.begin" />}
              </Button>
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}

export default function ScanPage() {
  return <RequireProfile><ScanScreen /></RequireProfile>;
}
