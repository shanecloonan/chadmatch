"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { destination, normalizeProfile } from "@/lib/profile";
import { PROFILE_COLUMNS, type Profile } from "@/lib/types";

export function EnterApp() {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createBrowserSupabase();
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: row } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", data.user.id).maybeSingle();
      setHref(destination(row ? normalizeProfile(row as Profile) : null));
    });
  }, []);

  if (href) {
    return (
      <div className="cta-row">
        <Link className="btn btn-primary cta" href={href}>Open App</Link>
      </div>
    );
  }
  return (
    <div className="cta-row">
      <Link className="btn btn-primary cta" href="/auth?tab=signup">Join with Email</Link>
      <Link className="btn btn-ghost cta" href="/auth?tab=signin">Sign In</Link>
    </div>
  );
}
