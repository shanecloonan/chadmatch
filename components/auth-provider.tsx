"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { destination, isAdmitted, normalizeProfile, profileComplete } from "@/lib/profile";
import { PROFILE_COLUMNS, type Profile } from "@/lib/types";
import { Loader } from "@/components/ui";

type AuthValue = {
  ready: boolean;
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  matchCount: number;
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
  const configured = isSupabaseConfigured();

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured()) return null;
    const supabase = createBrowserSupabase();
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      setUserId(null);
      setEmail(null);
      setProfile(null);
      setMatchCount(0);
      return null;
    }
    setUserId(user.id);
    setEmail(user.email ?? null);
    const { data } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle();
    const next = data ? normalizeProfile(data as Profile) : null;
    setProfile(next);
    const { count } = await supabase.from("cm_matches").select("id", { count: "exact", head: true }).eq("status", "active");
    setMatchCount(count ?? 0);
    return next;
  }, []);

  useEffect(() => {
    if (!configured) {
      setReady(true);
      return;
    }
    let alive = true;
    const supabase = createBrowserSupabase();
    refresh().finally(() => {
      if (alive) setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange(() => {
      void refresh();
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
  }, []);

  const value = useMemo(
    () => ({ ready, configured, userId, email, profile, matchCount, refresh, signOut }),
    [ready, configured, userId, email, profile, matchCount, refresh, signOut],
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
  const router = useRouter();
  useEffect(() => {
    if (auth.ready && auth.configured && !auth.userId) router.replace("/auth");
  }, [auth.ready, auth.configured, auth.userId, router]);
  if (!auth.ready) return <Loader />;
  if (!auth.configured) return <Loader label="Supabase is not configured" />;
  if (!auth.userId) return <Loader label="Taking you to sign in" />;
  return children;
}

export function RequireProfile({ children, admitted = false }: { children: React.ReactNode; admitted?: boolean }) {
  const auth = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!auth.ready || !auth.configured) return;
    if (!auth.userId) {
      router.replace("/auth");
      return;
    }
    if (!profileComplete(auth.profile)) {
      router.replace("/onboarding");
      return;
    }
    if (admitted && !isAdmitted(auth.profile)) router.replace("/scan");
  }, [admitted, auth, router]);

  if (!auth.ready || !auth.userId || !profileComplete(auth.profile)) return <Loader />;
  if (admitted && !isAdmitted(auth.profile)) return <Loader label="A current live scan opens Discover" />;
  return children;
}

export { destination, isAdmitted };
