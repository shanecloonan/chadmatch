"use client";

import { useEffect, useState } from "react";
import { Frame } from "@/components/app-shell";
import { Button } from "@/components/ui";
import { confirmationFailed, readConfirmLink } from "@/lib/email-confirm";
import { isAdmitted, normalizeProfile } from "@/lib/profile";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { PROFILE_COLUMNS, type Profile } from "@/lib/types";
import type { EmailOtpType } from "@supabase/supabase-js";

const SIGN_IN = "/auth?mode=signin";

type Status = "checking" | "confirmed" | "expired";

type Outcome = {
  status: Exclude<Status, "checking">;
  hasSession: boolean;
  continueHref: string;
};

type ConfirmCache = { task: Promise<Outcome> };

function go(href: string) {
  window.location.assign(href);
}

function stripSecrets() {
  const url = new URL(window.location.href);
  let changed = false;
  for (const key of ["code", "token_hash", "token", "access_token", "refresh_token", "expires_in", "expires_at", "token_type", "sb_flow_id"]) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      changed = true;
    }
  }
  if (url.hash) {
    const fragment = new URLSearchParams(url.hash.slice(1));
    const hasSecret = ["access_token", "refresh_token", "code", "token_hash"].some((key) => fragment.has(key));
    if (hasSecret) {
      url.hash = "";
      changed = true;
    }
  }
  if (!changed) return;
  const search = url.searchParams.toString();
  window.history.replaceState(null, "", `${url.pathname}${search ? `?${search}` : ""}${url.hash}`);
}

async function continueHref(userId: string) {
  try {
    const supabase = createBrowserSupabase();
    const { data, error } = await supabase.from("cm_profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
    if (error || !data) return "/onboarding";
    return isAdmitted(normalizeProfile(data as Profile)) ? "/discover" : "/onboarding";
  } catch {
    return "/onboarding";
  }
}

async function sessionOutcome(userId: string | null | undefined): Promise<Outcome> {
  if (!userId) return { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
  return { status: "confirmed", hasSession: true, continueHref: await continueHref(userId) };
}

async function settleConfirmation(): Promise<Outcome> {
  const link = readConfirmLink(window.location.search, window.location.hash);
  if (link.kind === "error") {
    stripSecrets();
    return { status: "expired", hasSession: false, continueHref: SIGN_IN };
  }
  if (!isSupabaseConfigured()) {
    stripSecrets();
    return { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
  }

  const supabase = createBrowserSupabase();
  try {
    if (link.kind === "code") {
      const { data, error } = await supabase.auth.exchangeCodeForSession(link.code);
      stripSecrets();
      if (error) {
        if (confirmationFailed(error)) return { status: "expired", hasSession: false, continueHref: SIGN_IN };
        return { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
      }
      return sessionOutcome(data.session?.user?.id);
    }

    if (link.kind === "otp") {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: link.tokenHash,
        type: link.type as EmailOtpType,
      });
      stripSecrets();
      if (error) {
        if (confirmationFailed(error)) return { status: "expired", hasSession: false, continueHref: SIGN_IN };
        return { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
      }
      return sessionOutcome(data.session?.user?.id ?? data.user?.id);
    }

    if (link.kind === "hash") {
      const { data, error } = await supabase.auth.setSession({
        access_token: link.accessToken,
        refresh_token: link.refreshToken,
      });
      stripSecrets();
      if (error) {
        if (confirmationFailed(error)) return { status: "expired", hasSession: false, continueHref: SIGN_IN };
        return { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
      }
      return sessionOutcome(data.session?.user?.id ?? data.user?.id);
    }

    const { data } = await supabase.auth.getUser();
    stripSecrets();
    return sessionOutcome(data.user?.id);
  } catch (error) {
    stripSecrets();
    const failure = error && typeof error === "object" ? (error as { message?: string; code?: string; name?: string }) : {};
    if (confirmationFailed(failure)) return { status: "expired", hasSession: false, continueHref: SIGN_IN };
    return { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
  }
}

function confirmationTask() {
  const holder = window as Window & { __ratingmatchEmailConfirm?: ConfirmCache };
  if (!holder.__ratingmatchEmailConfirm) holder.__ratingmatchEmailConfirm = { task: settleConfirmation() };
  return holder.__ratingmatchEmailConfirm.task;
}

const EXPIRED: Outcome = { status: "expired", hasSession: false, continueHref: SIGN_IN };

export function EmailConfirmation({ initialError = false }: { initialError?: boolean }) {
  const [outcome, setOutcome] = useState<Outcome | null>(initialError ? EXPIRED : null);

  useEffect(() => {
    let alive = true;
    const friendly: Outcome = { status: "confirmed", hasSession: false, continueHref: SIGN_IN };
    const timer = window.setTimeout(() => {
      if (alive) setOutcome((current) => current ?? friendly);
    }, 15000);
    confirmationTask()
      .then((next) => {
        if (alive) setOutcome(next);
      })
      .catch(() => {
        if (alive) setOutcome(friendly);
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  return <ConfirmationScreen outcome={outcome} />;
}

export function ConfirmationRouteError() {
  return <ConfirmationScreen outcome={EXPIRED} />;
}

export function ConfirmationScreen({ outcome }: { outcome: Outcome | null }) {
  const status = outcome?.status ?? "checking";
  const hasSession = outcome?.hasSession ?? false;
  const primaryHref = hasSession ? (outcome?.continueHref ?? "/onboarding") : SIGN_IN;

  return (
    <Frame>
      <div className="flex min-h-full flex-col px-6 py-10">
        <img src="/chadmatch-logo.jpg" alt="Rating Match" className="mx-auto h-auto w-40" />
        <div className="mt-6 rounded-[28px] bg-blush px-5 py-7 text-center" aria-live="polite">
          {status === "checking" ? (
            <>
              <h1 className="font-serif text-4xl leading-none tracking-tight">Confirming your email…</h1>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-body">One moment while Rating Match finishes signing you up.</p>
            </>
          ) : null}
          {status === "confirmed" ? (
            <>
              <h1 className="font-serif text-4xl leading-[1.05] tracking-tight">
                {hasSession ? "Thanks for signing up!" : "You're confirmed — thanks for signing up!"}
              </h1>
              <p className="mt-3 font-serif text-2xl leading-none text-pink">Your email is confirmed.</p>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-body">
                {hasSession
                  ? "Welcome to Rating Match. Set up your profile next. The live video check comes right after."
                  : "Sign in to Rating Match to finish your profile. If this link opened in Mail, the button below takes you there."}
              </p>
            </>
          ) : null}
          {status === "expired" ? (
            <>
              <h1 className="font-serif text-4xl leading-[1.05] tracking-tight">This link didn't work</h1>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-body">
                This confirmation link may have already been used or it expired. Sign in if you already confirmed your email.
              </p>
            </>
          ) : null}
        </div>
        {status === "checking" ? (
          <noscript>
            <div className="mt-6 flex flex-col gap-3">
              <a className="btn btn-primary w-full" href={SIGN_IN}>
                Sign in to Rating Match
              </a>
              <a className="btn btn-ghost w-full" href="/">
                Back to ratingmatch.com
              </a>
            </div>
          </noscript>
        ) : (
          <div className="mt-6 flex flex-col gap-3">
            {status === "confirmed" ? (
              <Button type="button" className="w-full" onClick={() => go(primaryHref)}>
                {hasSession ? "Continue to setup" : "Sign in to Rating Match"}
              </Button>
            ) : (
              <Button type="button" className="w-full" onClick={() => go(SIGN_IN)}>
                Sign In
              </Button>
            )}
            <Button type="button" variant="ghost" className="w-full" onClick={() => go("/")}>
              {status === "expired" ? "Back to Rating Match" : "Back to ratingmatch.com"}
            </Button>
          </div>
        )}
      </div>
    </Frame>
  );
}
