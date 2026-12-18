"use client";

import { useEffect, useState } from "react";
import { Portrait } from "@/components/portrait";
import { Button, Field, Notice } from "@/components/ui";
import { useAuth } from "@/components/auth-provider";
import { createBrowserSupabase } from "@/lib/supabase";
import { errorText, formatScore } from "@/lib/format";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type Draft = {
  enabled: boolean;
  linked: boolean;
  alias: string;
  headline: string;
  photoPath: string | null;
};

export function AfterDarkSettings({ variant = "profile" }: { variant?: "profile" | "join" }) {
  const { profile, userId, refresh } = useAuth();
  const [alias, setAlias] = useState(profile?.after_dark_alias ?? "");
  const [headline, setHeadline] = useState(profile?.after_dark_headline ?? "");
  const [enabled, setEnabled] = useState(Boolean(profile?.after_dark_enabled));
  const [linked, setLinked] = useState(Boolean(profile?.after_dark_linked));
  const [photoPath, setPhotoPath] = useState<string | null>(profile?.after_dark_photo_path ?? null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAlias(profile?.after_dark_alias ?? "");
    setHeadline(profile?.after_dark_headline ?? "");
    setEnabled(Boolean(profile?.after_dark_enabled));
    setLinked(Boolean(profile?.after_dark_linked));
    setPhotoPath(profile?.after_dark_photo_path ?? null);
  }, [profile?.after_dark_alias, profile?.after_dark_enabled, profile?.after_dark_headline, profile?.after_dark_linked, profile?.after_dark_photo_path]);

  function draft(patch: Partial<Draft> = {}): Draft {
    return {
      enabled: patch.enabled ?? enabled,
      linked: patch.linked ?? linked,
      alias: patch.alias ?? alias,
      headline: patch.headline ?? headline,
      photoPath: patch.photoPath === undefined ? photoPath : patch.photoPath,
    };
  }

  async function persist(next: Draft) {
    if (!userId) return false;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const trimmedAlias = next.alias.trim().slice(0, 40);
      const trimmedHeadline = next.headline.trim().slice(0, 140);
      const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({
        after_dark_enabled: next.enabled,
        after_dark_linked: next.linked,
        after_dark_alias: trimmedAlias || null,
        after_dark_headline: trimmedHeadline || null,
        after_dark_photo_path: next.photoPath,
      }).eq("id", userId);
      if (updateError) {
        setError(errorText(updateError));
        return false;
      }
      setAlias(trimmedAlias);
      setHeadline(trimmedHeadline);
      setEnabled(next.enabled);
      setLinked(next.linked);
      setPhotoPath(next.photoPath);
      setSaved(true);
      await refresh();
      return true;
    } catch (cause) {
      setError(errorText(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addPhoto(file: File) {
    if (!userId) return;
    const ext = TYPES[file.type];
    if (!ext) {
      setError("Use a JPEG, PNG, or WebP.");
      return;
    }
    if (file.size > 5_000_000) {
      setError("The vibe photo needs to be under 5 MB.");
      return;
    }
    setBusy(true);
    setError(null);
    const path = `${userId}/after-dark/${crypto.randomUUID()}.${ext}`;
    const supabase = createBrowserSupabase();
    try {
      const { error: uploadError } = await supabase.storage.from("cm-scans").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        setError(errorText(uploadError));
        return;
      }
      const previous = photoPath;
      const ok = await persist(draft({ photoPath: path }));
      if (ok && previous && previous !== path) {
        await supabase.storage.from("cm-scans").remove([previous]);
      }
      if (!ok) await supabase.storage.from("cm-scans").remove([path]);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto() {
    const previous = photoPath;
    const ok = await persist(draft({ photoPath: null }));
    if (ok && previous) await createBrowserSupabase().storage.from("cm-scans").remove([previous]);
  }

  const linkedCopy = variant === "join"
    ? "Link my After Dark card on my main profile"
    : "Show After Dark card button on my normal profile";

  return (
    <section className="after-dark-panel space-y-4 rounded-[28px] bg-[#161317] p-4 text-white">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Non-explicit · SFW</p>
        <h2 className="mt-1 font-serif text-3xl leading-none">After Dark / Casual Pool</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/75">A separate opt-in pool from your main dating deck. Casual vibe only — no explicit nudity. People&apos;s Rating /10 is the score. A current live video check is what lets other people see the card.</p>
        {profile && profile.after_dark_vote_count > 0 ? <p className="mt-2 text-sm font-semibold">Your People&apos;s {formatScore(profile.after_dark_score) ?? "—"}/10 · {profile.after_dark_vote_count}</p> : null}
      </div>
      {variant === "profile" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void persist(draft({ enabled: !enabled }))}
          className={`h-12 w-full rounded-full text-sm font-semibold ${enabled ? "bg-white text-ink" : "bg-white/10 text-white"}`}
        >
          {enabled ? "In the casual pool" : "Opt in to After Dark"}
        </button>
      ) : null}
      <Field label="Alias">
        <input value={alias} maxLength={40} placeholder="Optional anonymous name" onChange={(event) => setAlias(event.target.value)} />
      </Field>
      <p className="-mt-2 text-xs text-white/55">Leave the alias blank and the pool uses a short anonymous tag.</p>
      <Field label="Vibe headline">
        <input value={headline} maxLength={140} placeholder="A short non-explicit line" onChange={(event) => setHeadline(event.target.value)} />
      </Field>
      <div className="flex gap-3">
        <Portrait path={photoPath} alt={alias || "After Dark"} className="h-36 w-28 shrink-0 rounded-2xl" />
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          <label className={`btn btn-soft ${busy ? "opacity-60" : ""}`}>
            {photoPath ? "Replace vibe photo" : "Add vibe photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void addPhoto(file);
              }}
            />
          </label>
          {photoPath ? (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void removePhoto()}>Remove photo</button>
          ) : null}
          <p className="text-xs leading-relaxed text-white/55">Optional. Keep it non-explicit. Stored privately in your scan folder.</p>
        </div>
      </div>
      <label className="flex items-start gap-3 rounded-2xl bg-white/10 px-3 py-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 accent-pink"
          checked={linked}
          disabled={busy}
          onChange={(event) => {
            const next = event.target.checked;
            if (variant === "profile") void persist(draft({ linked: next }));
            else setLinked(next);
          }}
        />
        <span>{linkedCopy}</span>
      </label>
      {error ? <Notice>{error}</Notice> : null}
      {saved ? <Notice tone="ok">{variant === "join" && enabled ? "You're in After Dark." : "After Dark card saved."}</Notice> : null}
      {variant === "join" ? (
        <Button type="button" className="w-full" disabled={busy} onClick={() => void persist(draft({ enabled: true }))}>
          {busy ? "Saving" : "Join After Dark"}
        </Button>
      ) : (
        <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => void persist(draft())}>
          {busy ? "Saving" : "Save alias and headline"}
        </Button>
      )}
    </section>
  );
}
