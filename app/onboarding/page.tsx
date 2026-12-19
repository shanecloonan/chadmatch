"use client";

import { useEffect, useState } from "react";
import { RequireSession, useAuth } from "@/components/auth-provider";
import { hardNavigate } from "@/lib/navigate";
import { Frame } from "@/components/app-shell";
import { LocationButton, StatureFields } from "@/components/profile-fields";
import { InitialRatingField, roundScore } from "@/components/initial-rating";
import { Logo } from "@/components/logo";
import { Button, Field, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { cmToFeetInches, feetInchesToCm } from "@/lib/format";
import type { Gender, ScoreVisibility } from "@/lib/types";

const yearNow = new Date().getFullYear();

function OnboardingForm() {
  const { profile, userId, refresh } = useAuth();
  const { t, report } = useCopyText();
  const initial = cmToFeetInches(profile?.height_cm);
  const [name, setName] = useState(profile?.display_name ?? "");
  const [gender, setGender] = useState<Gender | "">(profile?.gender ?? "");
  const [year, setYear] = useState(profile?.birth_year ? String(profile.birth_year) : "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [region, setRegion] = useState(profile?.region ?? "");
  const [feet, setFeet] = useState<number | null>(initial?.feet ?? null);
  const [inches, setInches] = useState<number | null>(initial?.inches ?? null);
  const [weight, setWeight] = useState(profile?.weight_lbs ? String(profile.weight_lbs) : "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [pool, setPool] = useState<ScoreVisibility>(profile?.score_visibility ?? "public");
  const [feedOptIn, setFeedOptIn] = useState(Boolean(profile?.public_feed_opt_in));
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(profile?.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null);
  const [initialScore, setInitialScore] = useState(profile?.initial_self_score ?? 6.5);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.initial_self_score != null) setInitialScore(profile.initial_self_score);
  }, [profile?.initial_self_score]);

  useEffect(() => {
    if (!profile) return;
    const next = cmToFeetInches(profile.height_cm);
    setFeet(next?.feet ?? null);
    setInches(next?.inches ?? null);
  }, [profile]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) return;
    const birth = Number(year);
    const lbs = Number(weight);
    if (feet == null || inches == null) return setError(t("onboarding.err.height"));
    const height = feetInchesToCm(feet, inches);
    if (name.trim().length < 2) return setError(t("onboarding.err.name"));
    if (gender !== "man" && gender !== "woman") return setError(t("onboarding.err.gender"));
    if (!birth || birth > yearNow - 18 || birth < 1900) return setError(t("onboarding.err.age"));
    if (!city.trim() || !region.trim()) return setError(t("onboarding.err.place"));
    if (height < 120 || height > 230) return setError(t("onboarding.err.heightCheck"));
    if (!lbs || lbs < 70 || lbs > 600) return setError(t("onboarding.err.weight"));
    setBusy(true);
    setError(null);
    try {
      const payload = {
        display_name: name.trim(),
        gender,
        birth_year: birth,
        city: city.trim(),
        region: region.trim(),
        lat: coords && Number.isFinite(coords.lat) ? coords.lat : null,
        lng: coords && Number.isFinite(coords.lng) ? coords.lng : null,
        bio: bio.trim() || null,
        height_cm: height,
        weight_lbs: lbs,
        score_visibility: pool,
      };
      const supabase = createBrowserSupabase();
      const query = profile
        ? supabase.from("cm_profiles").update(payload).eq("id", userId)
        : supabase.from("cm_profiles").insert({ id: userId, ...payload, active_mode: "auto" });
      const { error: saveError } = await query;
      if (saveError) {
        setError(report(saveError));
        return;
      }
      const { error: scoreError } = await supabase.rpc("cm_set_initial_score", { p_score: roundScore(initialScore) });
      if (scoreError) {
        await refresh();
        setError(report(scoreError));
        return;
      }
      const { error: feedError } = await supabase.rpc("cm_set_public_feed_opt_in", { p_opt_in: feedOptIn });
      if (feedError) {
        await refresh();
        setError(report(feedError));
        return;
      }
      await refresh();
      hardNavigate("/scan");
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame>
      <form onSubmit={(event) => void save(event)} className="space-y-4 px-5 py-6">
        <Logo alt={t("meta.logoAlt")} className="h-12 w-12 rounded-full object-cover" />
        <h1 className="font-serif text-5xl leading-none"><Copy k="onboarding.title" /></h1>
        <p className="text-sm leading-relaxed text-body"><Copy k="onboarding.lede" /></p>
        <Field label={t("onboarding.displayName")}><input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} /></Field>
        <div className="grid grid-cols-2 gap-2">
          {(["man", "woman"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setGender(item)} className={`h-12 rounded-2xl font-semibold ${gender === item ? "bg-ink text-white" : "bg-blush"}`}>{item === "man" ? <Copy k="onboarding.man" /> : <Copy k="onboarding.woman" />}</button>
          ))}
        </div>
        <Field label={t("onboarding.birthYear")}>
          <input inputMode="numeric" value={year} onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))} placeholder={String(yearNow - 25)} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("onboarding.city")}><input value={city} onChange={(event) => setCity(event.target.value)} /></Field>
          <Field label={t("onboarding.region")}><input value={region} onChange={(event) => setRegion(event.target.value)} /></Field>
        </div>
        <LocationButton onFix={setCoords} />
        {coords && Number.isFinite(coords.lat) ? <p className="text-xs font-semibold text-pink"><Copy k="onboarding.locationSaved" /></p> : null}
        <StatureFields feet={feet} inches={inches} weight={weight} onFeet={setFeet} onInches={setInches} onWeight={setWeight} />
        <Field label={t("onboarding.bio")} hint={t("onboarding.bioHint")}><textarea value={bio} maxLength={280} onChange={(event) => setBio(event.target.value)} /></Field>
        <div className="grid gap-2">
          {([
            ["public", "onboarding.pool.public.title", "onboarding.pool.public.body"],
            ["private", "onboarding.pool.private.title", "onboarding.pool.private.body"],
          ] as const).map(([id, title, copy]) => (
            <button key={id} type="button" onClick={() => setPool(id)} className={`rounded-2xl p-3 text-left ${pool === id ? "bg-ink text-white" : "bg-blush"}`}>
              <strong><Copy k={title} /></strong>
              <p className="mt-1 text-sm opacity-80"><Copy k={copy} /></p>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setFeedOptIn((value) => !value)} className={`rounded-2xl p-3 text-left ${feedOptIn ? "bg-ink text-white" : "bg-blush"}`}>
          <strong><Copy k="onboarding.feed.title" /></strong>
          <p className="mt-1 text-sm opacity-80"><Copy k="onboarding.feed.body" /></p>
        </button>
        <InitialRatingField value={initialScore} onChange={setInitialScore} disabled={busy} />
        {error ? <Notice><Shown text={error} /></Notice> : null}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <Copy k="nav.saving" /> : <Copy k="onboarding.continue" />}</Button>
      </form>
    </Frame>
  );
}

export default function OnboardingPage() {
  return <RequireSession><OnboardingForm /></RequireSession>;
}
