"use client";

import { useState } from "react";
import { Portrait } from "@/components/portrait";
import { createBrowserSupabase } from "@/lib/supabase";
import { errorText } from "@/lib/format";
import { useAuth } from "@/components/auth-provider";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function ExtraPhotos() {
  const { profile, userId, refresh } = useAuth();
  const paths = profile?.extra_photo_paths ?? [];
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(next: string[]) {
    if (!userId) return;
    const { error: updateError } = await createBrowserSupabase().from("cm_profiles").update({ extra_photo_paths: next.slice(0, 3) }).eq("id", userId);
    if (updateError) throw updateError;
    await refresh();
  }

  async function add(file: File) {
    if (!userId || paths.length >= 3) return;
    const ext = TYPES[file.type];
    if (!ext) {
      setError("Use a JPEG, PNG, or WebP.");
      return;
    }
    if (file.size > 5_000_000) {
      setError("Each extra photo needs to be under 5 MB.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const path = `${userId}/extra-${Date.now()}.${ext}`;
      const supabase = createBrowserSupabase();
      const { error: uploadError } = await supabase.storage.from("cm-scans").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        setError(errorText(uploadError));
        return;
      }
      await save([...paths, path]);
    } catch (updateError) {
      setError(errorText(updateError));
    } finally {
      setBusy(false);
    }
  }

  async function remove(path: string) {
    setBusy(true);
    setError(null);
    try {
      await save(paths.filter((item) => item !== path));
      const { error: removeError } = await createBrowserSupabase().storage.from("cm-scans").remove([path]);
      if (removeError) setError(errorText(removeError));
    } catch (updateError) {
      setError(errorText(updateError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 border-t border-black/5 p-4">
      <div>
        <h2 className="font-serif text-3xl leading-none">Additional Photos (up to 3)</h2>
        <p className="mt-2 text-sm leading-relaxed text-body">The live video stays locked in slot 1. These photos are optional and only appear after it.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {paths.map((path) => (
          <div key={path} className="relative">
            <Portrait path={path} alt="Extra photo" className="aspect-[3/4] w-full rounded-2xl" />
            <button type="button" disabled={busy} onClick={() => void remove(path)} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold">
              Remove
            </button>
          </div>
        ))}
        {paths.length < 3 ? (
          <label className={`grid aspect-[3/4] cursor-pointer place-items-center rounded-2xl border border-dashed border-black/15 bg-white text-center text-xs font-semibold text-muted ${busy ? "opacity-60" : ""}`}>
            {busy ? "Saving" : "Add photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void add(file);
              }}
            />
          </label>
        ) : null}
      </div>
      {error ? <p className="text-xs text-rose-700">{error}</p> : null}
    </section>
  );
}
