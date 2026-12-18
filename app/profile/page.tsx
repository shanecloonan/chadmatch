"use client";

import { useEffect, useState } from "react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { hardNavigate } from "@/lib/navigate";
import { AppShell } from "@/components/app-shell";
import { Portrait } from "@/components/portrait";
import { BellCurve } from "@/components/bell-curve";
import { ScorePills, VerifiedBadge } from "@/components/scores";
import { LocationButton, StatureFields } from "@/components/profile-fields";
import { ExtraPhotos } from "@/components/extra-photos";
import { AfterDarkSettings } from "@/components/after-dark-settings";
import { Button, Field, Notice } from "@/components/ui";
import { createBrowserSupabase } from "@/lib/supabase";
import { cmToFeetInches, errorText, feetInchesToCm, formatDuration, formatScore, formatWhen } from "@/lib/format";
import { METRIC_META, type ScanMetrics } from "@/lib/scoring";
import type { FaceScanRow, ScoreVisibility } from "@/lib/types";

function ProfileScreen() {
  const { profile, userId, refresh, signOut, email } = useAuth();
  const initial = cmToFeetInches(profile?.height_cm);
  const [name, setName] = useState(profile?.display_name ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [region, setRegion] = useState(profile?.region ?? "");
  const [feet, setFeet] = useState<number | null>(initial?.feet ?? null);
  const [inches, setInches] = useState<number | null>(initial?.inches ?? null);
  const [weight, setWeight] = useState(profile?.weight_lbs ? String(profile.weight_lbs) : "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(profile?.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null);
  const [scans, setScans] = useState<FaceScanRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    void createBrowserSupabase()
      .from("cm_face_scans")
      .select("id, score, percentile, liveness_passed, metrics, snapshot_path, captured_at, expires_at")
      .order("captured_at", { ascending: false })
      .then(({ data }) => setScans((data ?? []) as FaceScanRow[]));
  }, [userId]);

  const latest = scans[0];
  const metrics = latest?.metrics as ScanMetrics | null;

  async function savePool(next: ScoreVisibility) {
    if (!userId || !profile) return;
    setError(null);
    try {
      const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({ score_visibility: next }).eq("id", userId);
      if (updateError) setError(errorText(updateError));
      else await refresh();
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) return;
    const lbs = Number(weight);
    if (feet == null || inches == null) return setError("Add your height.");
    const height = feetInchesToCm(feet, inches);
    if (name.trim().length < 2) return setError("Add a display name.");
    if (!city.trim() || !region.trim()) return setError("City and region are required.");
    if (height < 120 || height > 230) return setError("Check the height.");
    if (!lbs || lbs < 70 || lbs > 600) return setError("Weight needs to be between 70 and 600 lbs.");
    setBusy(true);
    setSaved(false);
    setError(null);
    try {
      const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({
        display_name: name.trim(),
        city: city.trim(),
        region: region.trim(),
        bio: bio.trim() || null,
        height_cm: height,
        weight_lbs: lbs,
        lat: coords && Number.isFinite(coords.lat) ? coords.lat : null,
        lng: coords && Number.isFinite(coords.lng) ? coords.lng : null,
      }).eq("id", userId);
      if (updateError) setError(errorText(updateError));
      else {
        setSaved(true);
        await refresh();
      }
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  const expiresIn = profile?.scan_expires_at ? new Date(profile.scan_expires_at).getTime() - Date.now() : 0;

  return (
    <AppShell title="Profile">
      <div className="space-y-4 px-4 py-4">
      <form onSubmit={(event) => void save(event)} className="space-y-4">
        <div className="overflow-hidden rounded-[28px] bg-blush">
          <div className="relative">
            <Portrait path={profile?.avatar_path} alt={profile?.display_name || "You"} className="aspect-[3/4] w-full" />
            <p className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em]">Live Scan · Card #1 · Locked</p>
          </div>
          {profile?.scan_verified ? <ExtraPhotos /> : null}
          <div className="space-y-2 p-4">
            <VerifiedBadge />
            <h1 className="font-serif text-4xl">{profile?.display_name}</h1>
            <p className="text-sm capitalize text-muted">{profile?.gender} · {profile?.score_visibility} pool · {email}</p>
            <ScorePills mine scan={profile?.latest_score ?? null} peoples={profile?.peoples_score ?? null} votes={profile?.peoples_vote_count ?? 0} visibility={profile?.score_visibility ?? "public"} />
            {profile?.latest_score != null ? <p className="text-sm">{formatScore(profile.latest_score)} /10 · {profile.percentile != null ? `${Number(profile.percentile).toFixed(1)}th percentile` : ""}</p> : null}
            {profile?.score_visibility === "private" ? <p className="text-xs text-muted">These numbers stay on your profile. Other Private-pool members do not see them.</p> : null}
          </div>
        </div>
        {profile?.latest_score != null ? <BellCurve score={Number(profile.latest_score)} caption="Your scan on the normal curve." /> : null}
        {metrics ? (
          <ul className="space-y-2">
            {METRIC_META.map((metric) => (
              <li key={metric.key} className="flex justify-between text-sm"><span>{metric.label}</span><strong>{metrics.subscores?.[metric.key]?.toFixed?.(1) ?? "—"}</strong></li>
            ))}
          </ul>
        ) : null}
        <div className="rounded-3xl bg-blush p-4">
          <p className="text-sm font-semibold">{expiresIn > 0 ? `Scan expires in ${formatDuration(expiresIn)}` : "Your live scan needs a refresh."}</p>
          <a href="/scan" className="btn btn-primary mt-3 w-full">Re-Scan Now</a>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(["public", "private"] as const).map((pool) => (
            <button key={pool} type="button" onClick={() => void savePool(pool)} className={`rounded-2xl px-3 py-3 text-sm font-semibold ${profile?.score_visibility === pool ? "bg-ink text-white" : "bg-blush"}`}>{pool === "public" ? "Public Score" : "Private Score"}</button>
          ))}
        </div>
        <Field label="Display name"><input value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="City"><input value={city} onChange={(event) => setCity(event.target.value)} /></Field>
          <Field label="State / region"><input value={region} onChange={(event) => setRegion(event.target.value)} /></Field>
        </div>
        <LocationButton onFix={setCoords} />
        <StatureFields feet={feet} inches={inches} weight={weight} onFeet={setFeet} onInches={setInches} onWeight={setWeight} />
        <Field label="Bio"><textarea value={bio} maxLength={500} onChange={(event) => setBio(event.target.value)} /></Field>
        {error ? <Notice>{error}</Notice> : null}
        {saved ? <Notice tone="ok">Profile saved.</Notice> : null}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving" : "Save profile"}</Button>
      </form>
        <AfterDarkSettings />
        <section className="space-y-2">
          <h2 className="font-serif text-3xl">Scan history</h2>
          {scans.map((scan) => (
            <div key={scan.id} className="flex justify-between rounded-2xl bg-blush px-3 py-2 text-sm">
              <span>{formatScore(Number(scan.score))} /10 · {Number(scan.percentile).toFixed(1)}th</span>
              <span className="text-muted">{formatWhen(scan.captured_at)}{scan.liveness_passed ? " · live" : ""}</span>
            </div>
          ))}
        </section>
        <Button type="button" variant="danger" className="w-full" onClick={() => {
          void (async () => {
            try {
              await Promise.race([
                signOut(),
                new Promise((resolve) => window.setTimeout(resolve, 6000)),
              ]);
            } finally {
              hardNavigate("/");
            }
          })();
        }}>Sign out</Button>
      </div>
    </AppShell>
  );
}

export default function ProfilePage() {
  return <RequireProfile><ProfileScreen /></RequireProfile>;
}
