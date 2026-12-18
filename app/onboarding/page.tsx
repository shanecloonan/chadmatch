"use client";

import { useEffect, useState } from "react";
import { RequireSession, useAuth } from "@/components/auth-provider";
import { hardNavigate } from "@/lib/navigate";
import { Frame } from "@/components/app-shell";
import { LocationButton, StatureFields } from "@/components/profile-fields";
import { InitialRatingField, roundScore } from "@/components/initial-rating";
import { Button, Field, Notice } from "@/components/ui";
import { createBrowserSupabase } from "@/lib/supabase";
import { cmToFeetInches, errorText, feetInchesToCm } from "@/lib/format";
import type { Gender, ScoreVisibility } from "@/lib/types";

const yearNow = new Date().getFullYear();

function OnboardingForm() {
  const { profile, userId, refresh } = useAuth();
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
    if (feet == null || inches == null) return setError("Add your height.");
    const height = feetInchesToCm(feet, inches);
    if (name.trim().length < 2) return setError("Add a display name.");
    if (gender !== "man" && gender !== "woman") return setError("Choose Man or Woman. Matching is male-female only.");
    if (!birth || birth > yearNow - 18 || birth < 1900) return setError("You need to be 18 or older.");
    if (!city.trim() || !region.trim()) return setError("Add a city and state or region.");
    if (height < 120 || height > 230) return setError("Check the height.");
    if (!lbs || lbs < 70 || lbs > 600) return setError("Weight needs to be between 70 and 600 lbs.");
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
        setError(errorText(saveError));
        return;
      }
      const { error: scoreError } = await supabase.rpc("cm_set_initial_score", { p_score: roundScore(initialScore) });
      if (scoreError) {
        await refresh();
        setError(errorText(scoreError));
        return;
      }
      await refresh();
      hardNavigate("/scan");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame>
      <form onSubmit={(event) => void save(event)} className="space-y-4 px-5 py-6">
        <img src="/chadmatch-logo.jpg" alt="Rating Match" className="h-12 w-12 rounded-full object-cover" />
        <h1 className="font-serif text-5xl leading-none">Your profile</h1>
        <p className="text-sm leading-relaxed text-body">Men match with women, and women match with men. Height and weight are required. The next step is a 20-second live video check.</p>
        <Field label="Display name"><input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} /></Field>
        <div className="grid grid-cols-2 gap-2">
          {(["man", "woman"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setGender(item)} className={`h-12 rounded-2xl font-semibold ${gender === item ? "bg-ink text-white" : "bg-blush"}`}>{item === "man" ? "Man" : "Woman"}</button>
          ))}
        </div>
        <Field label="Birth year">
          <input inputMode="numeric" value={year} onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))} placeholder={String(yearNow - 25)} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="City"><input value={city} onChange={(event) => setCity(event.target.value)} /></Field>
          <Field label="State / region"><input value={region} onChange={(event) => setRegion(event.target.value)} /></Field>
        </div>
        <LocationButton onFix={setCoords} />
        {coords && Number.isFinite(coords.lat) ? <p className="text-xs font-semibold text-pink">Approximate location saved.</p> : null}
        <StatureFields feet={feet} inches={inches} weight={weight} onFeet={setFeet} onInches={setInches} onWeight={setWeight} />
        <Field label="Bio" hint="Optional, short."><textarea value={bio} maxLength={280} onChange={(event) => setBio(event.target.value)} /></Field>
        <div className="grid gap-2">
          {([
            ["public", "Public Score Pool", "Show your /10 and meet Public members. Cards also show a public Yes / No count of likes and passes."],
            ["private", "Private Score Pool", "Hide your /10 and Yes / No counts. Your rating still powers Looksmatch with Private members."],
          ] as const).map(([id, title, copy]) => (
            <button key={id} type="button" onClick={() => setPool(id)} className={`rounded-2xl p-3 text-left ${pool === id ? "bg-ink text-white" : "bg-blush"}`}>
              <strong>{title}</strong>
              <p className="mt-1 text-sm opacity-80">{copy}</p>
            </button>
          ))}
        </div>
        <InitialRatingField value={initialScore} onChange={setInitialScore} disabled={busy} />
        {error ? <Notice>{error}</Notice> : null}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving" : "Continue to live video"}</Button>
      </form>
    </Frame>
  );
}

export default function OnboardingPage() {
  return <RequireSession><OnboardingForm /></RequireSession>;
}
