"use client";

import { useEffect, useState } from "react";
import { RequireProfile, useAuth } from "@/components/auth-provider";
import { hardNavigate } from "@/lib/navigate";
import { AppShell } from "@/components/app-shell";
import { LiveVideoPlayer } from "@/components/live-video";
import { Portrait } from "@/components/portrait";
import { BellCurve } from "@/components/bell-curve";
import { ScoreRow, ThreeRatings, VerifiedBadge } from "@/components/scores";
import { LocationButton, StatureFields } from "@/components/profile-fields";
import { ExtraPhotos } from "@/components/extra-photos";
import { AfterDarkSettings } from "@/components/after-dark-settings";
import { PublicFeedBadge } from "@/components/public-feed-badge";
import { PublicFeedSettings } from "@/components/public-feed-settings";
import { LiveVideoLockCard } from "@/components/live-video-lock";
import { Button, Field, Notice } from "@/components/ui";
import { Copy, Resolved, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { cmToFeetInches, feetInchesToCm, formatDuration, formatScore } from "@/lib/format";
import { liveVideoLock } from "@/lib/live-video";
import { genderLabel } from "@/lib/site-copy";
import { normalizeSwipeCounts } from "@/lib/profile";
import type { ScoreVisibility, SwipeCounts } from "@/lib/types";

function ProfileScreen() {
  const { profile, userId, refresh, signOut, email } = useAuth();
  const { t, report } = useCopyText();
  const initial = cmToFeetInches(profile?.height_cm);
  const [name, setName] = useState(profile?.display_name ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [region, setRegion] = useState(profile?.region ?? "");
  const [feet, setFeet] = useState<number | null>(initial?.feet ?? null);
  const [inches, setInches] = useState<number | null>(initial?.inches ?? null);
  const [weight, setWeight] = useState(profile?.weight_lbs ? String(profile.weight_lbs) : "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(profile?.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [swipeCounts, setSwipeCounts] = useState<SwipeCounts | null>(null);

  useEffect(() => {
    if (!userId || profile?.score_visibility !== "public") {
      setSwipeCounts(null);
      return;
    }
    let dead = false;
    void (async () => {
      try {
        const { data, error: rpcError } = await createBrowserSupabase().rpc("cm_get_my_swipe_counts");
        if (dead) return;
        setSwipeCounts(rpcError ? null : normalizeSwipeCounts(data));
      } catch {
        if (!dead) setSwipeCounts(null);
      }
    })();
    return () => {
      dead = true;
    };
  }, [userId, profile?.score_visibility]);

  async function savePool(next: ScoreVisibility) {
    if (!userId || !profile) return;
    setError(null);
    try {
      const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({ score_visibility: next }).eq("id", userId);
      if (updateError) setError(report(updateError));
      else await refresh();
    } catch (cause) {
      setError(report(cause));
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) return;
    const lbs = Number(weight);
    if (feet == null || inches == null) return setError(t("onboarding.err.height"));
    const height = feetInchesToCm(feet, inches);
    if (name.trim().length < 2) return setError(t("onboarding.err.name"));
    if (!city.trim() || !region.trim()) return setError(t("profile.err.place"));
    if (height < 120 || height > 230) return setError(t("onboarding.err.heightCheck"));
    if (!lbs || lbs < 70 || lbs > 600) return setError(t("onboarding.err.weight"));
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
      if (updateError) setError(report(updateError));
      else {
        setSaved(true);
        await refresh();
      }
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  const expiresIn = profile?.scan_expires_at ? new Date(profile.scan_expires_at).getTime() - Date.now() : 0;
  const lock = liveVideoLock(profile);

  return (
    <AppShell title={t("profile.title")}>
      <div className="space-y-4 px-4 py-4">
      <form onSubmit={(event) => void save(event)} className="space-y-4">
        <div className="overflow-hidden rounded-[28px] bg-blush">
          <div className="relative">
            {profile?.scan_video_path ? (
              <LiveVideoPlayer videoPath={profile.scan_video_path} posterPath={profile.avatar_path} alt={profile.display_name || t("nav.you")} className="aspect-[3/4] w-full" />
            ) : (
              <Portrait path={profile?.avatar_path} alt={profile?.display_name || t("nav.you")} className="aspect-[3/4] w-full" />
            )}
            {profile?.scan_video_path ? <p className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"><Copy k="nav.liveVideo" /></p> : null}
            {lock ? <p className="pointer-events-none absolute right-3 top-3 z-20 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-950"><Copy k="scan.locked.badge" /></p> : null}
          </div>
          {profile?.scan_verified ? <ExtraPhotos /> : null}
          <div className="space-y-2 p-4">
            <div className="flex flex-wrap gap-2">
              {profile?.scan_verified ? <VerifiedBadge /> : null}
              <PublicFeedBadge optedIn={profile?.public_feed_opt_in} score={profile?.public_score} votes={profile?.public_vote_count} />
            </div>
            <h1 className="font-serif text-4xl">{profile?.display_name}</h1>
            <p className="text-sm capitalize text-muted"><Resolved>{genderLabel(profile?.gender, t)}</Resolved> · <Copy k="profile.poolLine" vars={{ pool: t(profile?.score_visibility === "private" ? "profile.pool.private" : "profile.pool.public") }} /> · {email}</p>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k="profile.ratings" /></p>
            <ThreeRatings
              mine
              membersScore={profile?.peoples_score ?? null}
              membersCount={profile?.peoples_vote_count ?? 0}
              publicScore={profile?.public_score ?? null}
              publicCount={profile?.public_vote_count ?? 0}
              publicOptIn={profile?.public_feed_opt_in}
              postCallScore={profile?.post_call_score ?? null}
              postCallCount={profile?.post_call_vote_count ?? 0}
              visibility={profile?.score_visibility ?? "public"}
            />
            <ScoreRow mine peoples={profile?.peoples_score ?? null} votes={profile?.peoples_vote_count ?? 0} visibility={profile?.score_visibility ?? "public"} yes={swipeCounts?.yes_count ?? null} no={swipeCounts?.no_count ?? null} />
            {profile?.initial_self_score != null ? <p className="text-xs text-muted"><Copy k="profile.starting" vars={{ score: formatScore(profile.initial_self_score) ?? "" }} /></p> : null}
            {profile?.score_visibility === "private" ? <p className="text-xs text-muted"><Copy k="profile.privateNote" /></p> : null}
          </div>
        </div>
        {profile?.peoples_score != null ? <BellCurve score={Number(profile.peoples_score)} captionKey="profile.curve" /> : null}
        {lock ? (
          <LiveVideoLockCard variant="compact" lock={lock} alt={profile?.display_name || t("nav.you")} />
        ) : (
          <div className="rounded-3xl bg-blush p-4">
            <p className="text-sm font-semibold">{expiresIn > 0 ? <Copy k="profile.expires" vars={{ duration: formatDuration(expiresIn) }} /> : <Copy k="scan.refresh" />}</p>
            <a href="/scan" className="btn btn-primary mt-3 w-full">{profile?.scan_video_path ? <Copy k="scan.rerecord" /> : <Copy k="profile.record" />}</a>
          </div>
        )}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {(["public", "private"] as const).map((pool) => (
              <button key={pool} type="button" onClick={() => void savePool(pool)} className={`rounded-2xl px-3 py-3 text-sm font-semibold ${profile?.score_visibility === pool ? "bg-ink text-white" : "bg-blush"}`}>{pool === "public" ? <Copy k="profile.publicScore" /> : <Copy k="profile.privateScore" />}</button>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-muted">
            {profile?.score_visibility === "public"
              ? <Copy k="profile.publicHelp" />
              : <Copy k="profile.privateHelp" />}
          </p>
        </div>
        <Field label={t("profile.displayName")}><input value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("profile.city")}><input value={city} onChange={(event) => setCity(event.target.value)} /></Field>
          <Field label={t("profile.region")}><input value={region} onChange={(event) => setRegion(event.target.value)} /></Field>
        </div>
        <LocationButton onFix={setCoords} />
        <StatureFields feet={feet} inches={inches} weight={weight} onFeet={setFeet} onInches={setInches} onWeight={setWeight} />
        <Field label={t("profile.bio")}><textarea value={bio} maxLength={500} onChange={(event) => setBio(event.target.value)} /></Field>
        {error ? <Notice><Shown text={error} /></Notice> : null}
        {saved ? <Notice tone="ok"><Copy k="profile.saved" /></Notice> : null}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <Copy k="nav.saving" /> : <Copy k="profile.save" />}</Button>
      </form>
        <PublicFeedSettings />
        <AfterDarkSettings />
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
        }}><Copy k="nav.signOut" /></Button>
      </div>
    </AppShell>
  );
}

export default function ProfilePage() {
  return <RequireProfile><ProfileScreen /></RequireProfile>;
}
