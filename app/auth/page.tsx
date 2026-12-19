"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { destination, normalizeProfile } from "@/lib/profile";
import { hardNavigate, safeInternalPath } from "@/lib/navigate";
import { PROFILE_COLUMNS, type Profile } from "@/lib/types";
import { emailConfirmationRedirect } from "@/lib/email-confirm";
import { Frame } from "@/components/app-shell";
import { Logo } from "@/components/logo";
import { Button, Field, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";

export default function AuthPage() {
  const { t, report } = useCopyText();
  const [tab, setTab] = useState<"signup" | "signin">("signup");
  const [forgot, setForgot] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    if (mode === "signin" || mode === "signup") setTab(mode);
    setNextPath(safeInternalPath(params.get("next")));
  }, []);

  async function routeNext() {
    const supabase = createBrowserSupabase();
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!data.user) {
      setError(t("auth.err.session"));
      return;
    }
    const { data: row, error: profileError } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", data.user.id).maybeSingle();
    if (profileError) throw profileError;
    hardNavigate(nextPath || destination(row ? normalizeProfile(row as Profile) : null));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("auth.err.email"));
      return;
    }
    if (password.length < 8) {
      setError(t("auth.err.password"));
      return;
    }
    if (!isSupabaseConfigured()) {
      setError(t("auth.err.config"));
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
          setError(report(signError));
          return;
        }
        if (!data.session) {
          setInfo(t("auth.info.confirmEmail"));
          setTab("signin");
          return;
        }
      } else {
        const { error: signError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signError) {
          setError(report(signError));
          return;
        }
      }
      await routeNext();
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  async function sendReset(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("auth.err.email"));
      return;
    }
    if (!isSupabaseConfigured()) {
      setError(t("auth.err.config"));
      return;
    }
    setBusy(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error: resetError } = await createBrowserSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (resetError) {
        setError(report(resetError));
        return;
      }
      setInfo(t("auth.forgot.sent"));
    } catch (cause) {
      setError(report(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame>
      <form onSubmit={(event) => void (forgot ? sendReset(event) : submit(event))} className="flex min-h-full flex-col px-5 py-8">
        <a href="/" className="mx-auto"><Logo alt={t("meta.logoAlt")} className="h-20 w-20 rounded-full object-cover" /></a>
        <h1 className="mt-4 text-center font-serif text-5xl">{forgot ? <Copy k="auth.forgot.title" /> : <Copy k="auth.welcome" />}</h1>
        <p className="mt-2 text-center text-sm text-body">{forgot ? <Copy k="auth.forgot.body" /> : <Copy k="auth.lede" />}</p>
        {forgot ? null : (
          <div className="mt-6 grid grid-cols-2 rounded-full bg-blush p-1">
            {(["signup", "signin"] as const).map((item) => (
              <button key={item} type="button" onClick={() => { setTab(item); setError(null); setInfo(null); }} className={`h-10 rounded-full text-sm font-semibold ${tab === item ? "bg-white shadow-sm" : "text-muted"}`}>
                {item === "signup" ? <Copy k="nav.signUp" /> : <Copy k="nav.signIn" />}
              </button>
            ))}
          </div>
        )}
        <div className="mt-6 space-y-3">
          <Field label={t("auth.email")}><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
          {forgot ? null : (
            <Field label={t("auth.password")}><input type="password" autoComplete={tab === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required /></Field>
          )}
          {tab === "signin" && !forgot ? (
            <button type="button" className="text-sm font-semibold text-pink" onClick={() => { setForgot(true); setError(null); setInfo(null); }}>
              <Copy k="auth.forgot.link" />
            </button>
          ) : null}
          {error ? <Notice><Shown text={error} /></Notice> : null}
          {info ? <Notice tone="ok"><Shown text={info} /></Notice> : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? <Copy k="nav.pleaseWait" /> : forgot ? <Copy k="auth.forgot.send" /> : tab === "signup" ? <Copy k="nav.createAccount" /> : <Copy k="nav.signInSubmit" />}
          </Button>
          {forgot ? (
            <Button type="button" variant="ghost" className="w-full" onClick={() => { setForgot(false); setError(null); setInfo(null); }}>
              <Copy k="auth.forgot.back" />
            </Button>
          ) : null}
        </div>
      </form>
    </Frame>
  );
}
