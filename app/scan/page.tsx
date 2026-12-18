"use client";

import { useEffect, useState } from "react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { InitialRatingField, roundScore } from "@/components/initial-rating";
import { LiveVideoCheck, type LiveCapture } from "@/components/live-video-check";
import { Button, Notice } from "@/components/ui";
import { preloadFaceDetector } from "@/lib/face-detector";
import { createBrowserSupabase } from "@/lib/supabase";
import { errorText, formatDuration, formatScore } from "@/lib/format";
import { extensionFor } from "@/lib/live-video";
import { isAdmitted } from "@/lib/profile";

function ScanScreen() {
  const { profile, userId } = useAuth();
  const needsInitial = profile?.initial_self_score == null;
  const [phase, setPhase] = useState<"intro" | "camera">("intro");
  const [initial, setInitial] = useState(profile?.initial_self_score ?? 6.5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.initial_self_score != null) setInitial(profile.initial_self_score);
  }, [profile?.initial_self_score]);

  useEffect(() => {
    preloadFaceDetector();
  }, []);

  async function finish(capture: LiveCapture) {
    if (!userId || busy) return;
    setBusy(true);
    setError(null);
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
        setError(errorText(results[failed]?.error));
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
        setError(errorText(rpcError));
        await supabase.storage.from("cm-scans").remove(uploaded);
        return;
      }
      window.location.assign("/discover");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  const expires = profile?.scan_expires_at;
  const expiresIn = expires ? new Date(expires).getTime() - Date.now() : 0;
  const admitted = isAdmitted(profile);

  return (
    <AppShell title="Live video">
      {phase === "camera" ? (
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
          {error ? <Notice>{error}</Notice> : null}
          <section className="space-y-3">
            <img src="/chadmatch-logo.jpg" alt="Rating Match" className="h-14 w-14 rounded-full object-cover" />
            <h1 className="font-serif text-5xl leading-none">A live video check.</h1>
            <p className="text-sm leading-relaxed text-body">
              Twenty seconds on camera: look straight, turn left, turn right, then a natural smile and a slight nod. The clip stays locked as Card #1 for 30 days. Nothing is taken from your gallery.
            </p>
            {admitted ? (
              <p className="text-sm font-semibold">
                {expiresIn > 0 ? `Your live video is current for ${formatDuration(expiresIn)}.` : "Your live video check needs a refresh."}
              </p>
            ) : (
              <p className="text-sm font-semibold">A finished live video admits you for 30 days.</p>
            )}
            {needsInitial ? (
              <InitialRatingField value={initial} onChange={setInitial} />
            ) : (
              <p className="text-sm leading-relaxed text-body">
                Starting rating {formatScore(profile?.initial_self_score)}/10 already counts as 1 vote.
              </p>
            )}
            <Button type="button" className="w-full" onClick={() => { setError(null); setPhase("camera"); }}>
              {admitted ? "Re-record live video" : "Begin live video"}
            </Button>
          </section>
        </div>
      )}
    </AppShell>
  );
}

export default function ScanPage() {
  return <RequireProfile><ScanScreen /></RequireProfile>;
}
