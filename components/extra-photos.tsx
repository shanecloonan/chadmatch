"use client";

import { useState } from "react";
import { Portrait } from "@/components/portrait";
import { createBrowserSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";
import { Copy, Shown, useCopyText } from "@/components/copy";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function ExtraPhotos() {
  const { profile, userId, refresh } = useAuth();
  const { t, report } = useCopyText();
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
      setError(t("dark.err.photoType"));
      return;
    }
    if (file.size > 5_000_000) {
      setError(t("profile.photos.size"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const path = `${userId}/extra-${Date.now()}.${ext}`;
      const supabase = createBrowserSupabase();
      const { error: uploadError } = await supabase.storage.from("cm-scans").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        setError(report(uploadError));
        return;
      }
      await save([...paths, path]);
    } catch (updateError) {
      setError(report(updateError));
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
      if (removeError) setError(report(removeError));
    } catch (updateError) {
      setError(report(updateError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 border-t border-black/5 p-4">
      <div>
        <h2 className="font-serif text-3xl leading-none"><Copy k="profile.photos.title" /></h2>
        <p className="mt-2 text-sm leading-relaxed text-body"><Copy k="profile.photos.body" /></p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {paths.map((path) => (
          <div key={path} className="relative">
            <Portrait path={path} alt={t("popup.extra.alt")} className="aspect-[3/4] w-full rounded-2xl" />
            <button type="button" disabled={busy} onClick={() => void remove(path)} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold">
              <Copy k="nav.remove" />
            </button>
          </div>
        ))}
        {paths.length < 3 ? (
          <label className={`grid aspect-[3/4] cursor-pointer place-items-center rounded-2xl border border-dashed border-black/15 bg-white text-center text-xs font-semibold text-muted ${busy ? "opacity-60" : ""}`}>
            {busy ? <Copy k="nav.saving" /> : <Copy k="nav.addPhoto" />}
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
      {error ? <p className="text-xs text-rose-700"><Shown text={error} /></p> : null}
    </section>
  );
}
