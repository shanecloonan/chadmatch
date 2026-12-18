"use client";

import { useEffect, useState } from "react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { hardNavigate } from "@/lib/navigate";
import { AppShell } from "@/components/app-shell";
import { FaceScanner, type ScanCapture } from "@/components/face-scanner";
import { BellCurve } from "@/components/bell-curve";
import { Button, Notice } from "@/components/ui";
import { createBrowserSupabase } from "@/lib/supabase";
import { errorText, formatDuration, formatScore } from "@/lib/format";
import { METRIC_META, type ScanMetrics } from "@/lib/scoring";
import { isAdmitted } from "@/lib/profile";

function ScanScreen() {
  const { profile, userId, refresh } = useAuth();
  const [phase, setPhase] = useState<"intro" | "camera" | "saving" | "result">(isAdmitted(profile) ? "result" : "intro");
  const [capture, setCapture] = useState<ScanCapture | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedMetrics, setSavedMetrics] = useState<ScanMetrics | null>(null);

  useEffect(() => {
    if (!userId || phase === "camera") return;
    void createBrowserSupabase()
      .from("cm_face_scans")
      .select("metrics")
      .order("captured_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setSavedMetrics((data?.metrics as ScanMetrics | null) ?? null));
  }, [phase, userId]);

  async function finish(next: ScanCapture) {
    if (!userId) return;
    setCapture(next);
    setPhase("saving");
    setError(null);
    const path = `${userId}/scan-${Date.now()}.jpg`;
    try {
      const supabase = createBrowserSupabase();
      const { error: uploadError } = await supabase.storage.from("cm-scans").upload(path, next.blob, { contentType: "image/jpeg", upsert: false });
      if (uploadError) {
        setError(errorText(uploadError));
        setPhase("camera");
        return;
      }
      const { error: rpcError } = await supabase.rpc("cm_submit_face_scan", {
        p_score: next.score,
        p_percentile: next.percentile,
        p_liveness_passed: true,
        p_metrics: next.metrics,
        p_snapshot_path: path,
      });
      if (rpcError) {
        setError(errorText(rpcError));
        setPhase("camera");
        return;
      }
      await refresh();
      setPhase("result");
    } catch (cause) {
      setError(errorText(cause));
      setPhase("camera");
    }
  }

  const metrics = capture?.metrics ?? savedMetrics;
  const score = capture?.score ?? profile?.latest_score ?? null;
  const percentile = capture?.percentile ?? profile?.percentile ?? null;
  const expires = profile?.scan_expires_at;

  return (
    <AppShell title="Live scan">
      {phase === "camera" ? (
        <FaceScanner notice={error} onCancel={() => setPhase(isAdmitted(profile) ? "result" : "intro")} onCapture={(next) => void finish(next)} />
      ) : (
        <div className="space-y-4 px-4 py-5">
          {error ? <Notice>{error}</Notice> : null}
          {phase === "intro" ? (
            <section className="space-y-3">
              <img src="/chadmatch-logo.jpg" alt="" className="h-14 w-14 rounded-full object-cover" />
              <h1 className="font-serif text-5xl leading-none">A live scan.</h1>
              <p className="text-sm leading-relaxed text-body">Look straight and blink, turn slightly left, turn slightly right, then hold a relaxed face. The portrait is captured from the camera. Nothing is uploaded from your gallery.</p>
              <Button type="button" className="w-full" onClick={() => setPhase("camera")}>Begin scan</Button>
            </section>
          ) : null}
          {phase === "saving" ? <p className="text-sm text-muted">Saving your live scan…</p> : null}
          {phase === "result" && score != null ? (
            <section className="space-y-4">
              <p className="chip chip-pink"><i className="live-dot" /> Live-Scan Verified</p>
              <h1 className="font-serif text-6xl leading-none">{formatScore(score)}<span className="ml-2 font-sans text-lg text-muted">/10</span></h1>
              <p className="text-sm text-body">{percentile != null ? `${Number(percentile).toFixed(1)}th percentile on a normal curve.` : "Your scan is in."} {expires ? `Rescan in ${formatDuration(new Date(expires).getTime() - Date.now())}.` : null}</p>
              <p className="text-sm font-semibold">You&apos;re in. A passed live scan is all it takes.</p>
              <BellCurve score={Number(score)} caption="Where your score lands. No cutoff." />
              {metrics ? (
                <ul className="space-y-3">
                  {METRIC_META.map((metric) => (
                    <li key={metric.key}>
                      <div className="mb-1 flex justify-between text-sm"><span>{metric.label}</span><strong>{metrics.subscores[metric.key].toFixed(1)}</strong></div>
                      <div className="h-1.5 rounded-full bg-blush-2"><div className="h-full rounded-full bg-gradient-to-r from-pink to-pink-soft" style={{ width: `${metrics.subscores[metric.key] * 10}%` }} /></div>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="grid gap-2">
                <Button type="button" onClick={() => hardNavigate("/discover")}>Continue to Discover</Button>
                <Button type="button" variant="ghost" onClick={() => setPhase("camera")}>Re-scan now</Button>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}

export default function ScanPage() {
  return <RequireProfile><ScanScreen /></RequireProfile>;
}
