"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { destination, normalizeProfile } from "@/lib/profile";
import { PROFILE_COLUMNS, type Profile } from "@/lib/types";

export function EnterApp() {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createBrowserSupabase();
    void supabase.auth.getUser().then(async ({ data, error }) => {
      if (error || !data.user) return;
      const { data: row, error: profileError } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", data.user.id).maybeSingle();
      if (profileError) return;
      setHref(destination(row ? normalizeProfile(row as Profile) : null));
    }).catch(() => undefined);
  }, []);

  if (href) {
    return (
      <div className="cta-row">
        <a className="btn btn-primary cta" href={href}>Open App</a>
      </div>
    );
  }
  return (
    <div className="cta-row">
      <a className="btn btn-primary cta" href="/auth?mode=signup">Sign Up</a>
      <a className="btn btn-ghost cta" href="/auth?mode=signin">Sign In</a>
    </div>
  );
}
