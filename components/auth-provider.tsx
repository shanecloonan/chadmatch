"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { destination, isAdmitted, normalizeProfile, profileComplete } from "@/lib/profile";
import { hardNavigate } from "@/lib/navigate";
import { PROFILE_COLUMNS, type PendingCallRating, type Profile } from "@/lib/types";
import { Loader } from "@/components/ui";
import { useSiteCopy } from "@/components/SiteCopyProvider";

type AuthValue = {
  ready: boolean;
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  matchCount: number;
  pendingRating: PendingCallRating | null;
  refresh: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [matchCount, setMatchCount] = useState(0);
  const [pendingRating, setPendingRating] = useState<PendingCallRating | null>(null);
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const configured = isSupabaseConfigured();

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured()) return null;
    const supabase = createBrowserSupabase();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    const user = userData.user;
    if (!user) {
      setUserId(null);
      setEmail(null);
      setProfile(null);
      setMatchCount(0);
      setPendingRating(null);
      return null;
    }
    setUserId(user.id);
    setEmail(user.email ?? null);
    const { data, error: profileError } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle();
    if (profileError) throw profileError;
    const next = data ? normalizeProfile(data as Profile) : null;
    setProfile(next);
    await supabase.rpc("cm_expire_stale_matches").then(() => undefined, () => undefined);
    const [{ count }, pendingResult] = await Promise.all([
      supabase.from("cm_matches").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.rpc("cm_get_pending_call_rating"),
    ]);
    setMatchCount(count ?? 0);
    const pendingRow = (Array.isArray(pendingResult.data) ? pendingResult.data[0] : pendingResult.data) as PendingCallRating | null;
    setPendingRating(pendingRow?.call_id ? pendingRow : null);
    return next;
  }, []);

  useEffect(() => {
    if (!configured) {
      setReady(true);
      return;
    }
    let alive = true;
    const supabase = createBrowserSupabase();
    // The confirmation page owns the auth lock while it exchanges the email code.
    // A parallel getUser here queues behind that exchange and can stall the buttons.
    if (pathnameRef.current === "/auth/callback" || pathnameRef.current === "/auth/confirmed") {
      setReady(true);
    } else {
      refresh()
        .catch(() => undefined)
        .finally(() => {
          if (alive) setReady(true);
        });
    }
    // Supabase holds the auth lock for the whole callback. Another getUser() inside it deadlocks every later button.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      window.setTimeout(() => {
        void refresh().catch(() => undefined);
      }, 0);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [configured, refresh]);

  useEffect(() => {
    if (!configured || !userId) return;
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel(`matches-badge-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_matches" }, () => {
        void supabase
          .from("cm_matches")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .then(({ count }) => setMatchCount(count ?? 0));
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, userId]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured()) await createBrowserSupabase().auth.signOut();
    setUserId(null);
    setEmail(null);
    setProfile(null);
    setMatchCount(0);
    setPendingRating(null);
  }, []);

  const value = useMemo(
    () => ({ ready, configured, userId, email, profile, matchCount, pendingRating, refresh, signOut }),
    [ready, configured, userId, email, profile, matchCount, pendingRating, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function RequireSession({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const { t } = useSiteCopy();
  const pathname = usePathname();
  useEffect(() => {
    if (auth.ready && auth.configured && !auth.userId && pathname !== "/auth") hardNavigate("/auth");
  }, [auth.ready, auth.configured, auth.userId, pathname]);
  if (!auth.ready) return <Loader />;
  if (!auth.configured) return <Loader label={t("auth.gate.supabase")} />;
  if (!auth.userId) return <Loader label={t("auth.gate.signIn")} />;
  return children;
}

export function RequireProfile({ children, admitted = false }: { children: React.ReactNode; admitted?: boolean }) {
  const auth = useAuth();
  const { t } = useSiteCopy();
  const pathname = usePathname();
  useEffect(() => {
    if (!auth.ready || !auth.configured) return;
    if (!auth.userId) {
      if (pathname !== "/auth") hardNavigate("/auth");
      return;
    }
    if (!profileComplete(auth.profile)) {
      if (pathname !== "/onboarding") hardNavigate("/onboarding");
      return;
    }
    if (admitted && !isAdmitted(auth.profile) && pathname !== "/scan") hardNavigate("/scan");
  }, [admitted, auth, pathname]);

  if (!auth.configured) return <Loader label={t("auth.gate.supabase")} />;
  if (!auth.ready || !auth.userId || !profileComplete(auth.profile)) return <Loader />;
  if (admitted && !isAdmitted(auth.profile)) return <Loader label={t("auth.gate.video")} />;
  return children;
}

export { destination, isAdmitted };
