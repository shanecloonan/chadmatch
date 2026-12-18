"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { destination, normalizeProfile } from "@/lib/profile";
import { hardNavigate } from "@/lib/navigate";
import { PROFILE_COLUMNS, type Profile } from "@/lib/types";
import { emailConfirmationRedirect } from "@/lib/email-confirm";
import { errorText } from "@/lib/format";
import { Frame } from "@/components/app-shell";
import { Button, Field, Notice } from "@/components/ui";

export default function AuthPage() {
  const [tab, setTab] = useState<"signup" | "signin">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get("mode");
    if (mode === "signin" || mode === "signup") setTab(mode);
  }, []);

  async function routeNext() {
    const supabase = createBrowserSupabase();
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!data.user) {
      setError("Signed in, but the session was not saved. Tap the button again.");
      return;
    }
    const { data: row, error: profileError } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", data.user.id).maybeSingle();
    if (profileError) throw profileError;
    hardNavigate(destination(row ? normalizeProfile(row as Profile) : null));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (!isSupabaseConfigured()) {
      setError("Supabase environment variables are not available in this build.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createBrowserSupabase();
      if (tab === "signup") {
        const { data, error: signError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: emailConfirmationRedirect() },
        });
        if (signError) {
          setError(errorText(signError));
          return;
        }
        if (!data.session) {
          setInfo("Check your email to confirm the account, then sign in.");
          setTab("signin");
          return;
        }
      } else {
        const { error: signError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signError) {
          setError(errorText(signError));
          return;
        }
      }
      await routeNext();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame>
      <form onSubmit={(event) => void submit(event)} className="flex min-h-full flex-col px-5 py-8">
        <a href="/" className="mx-auto"><img src="/chadmatch-logo.jpg" alt="Rating Match" className="h-20 w-20 rounded-full object-cover" /></a>
        <h1 className="mt-4 text-center font-serif text-5xl">Welcome in.</h1>
        <p className="mt-2 text-center text-sm text-body">Men meet women. A live video check comes right after your profile.</p>
        <div className="mt-6 grid grid-cols-2 rounded-full bg-blush p-1">
          {(["signup", "signin"] as const).map((item) => (
            <button key={item} type="button" onClick={() => { setTab(item); setError(null); setInfo(null); }} className={`h-10 rounded-full text-sm font-semibold ${tab === item ? "bg-white shadow-sm" : "text-muted"}`}>
              {item === "signup" ? "Sign Up" : "Sign In"}
            </button>
          ))}
        </div>
        <div className="mt-6 space-y-3">
          <Field label="Email"><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
          <Field label="Password"><input type="password" autoComplete={tab === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required /></Field>
          {error ? <Notice>{error}</Notice> : null}
          {info ? <Notice tone="ok">{info}</Notice> : null}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait" : tab === "signup" ? "Create account" : "Sign in"}</Button>
        </div>
      </form>
    </Frame>
  );
}
