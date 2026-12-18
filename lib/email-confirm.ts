const FALLBACK_CONFIRM_URL = "https://ratingmatch.com/auth/callback";

const EMAIL_OTP_TYPES = ["signup", "invite", "magiclink", "recovery", "email_change", "email"] as const;

export type ConfirmOtpType = (typeof EMAIL_OTP_TYPES)[number];

export type ConfirmLink =
  | { kind: "error" }
  | { kind: "code"; code: string }
  | { kind: "otp"; tokenHash: string; type: ConfirmOtpType }
  | { kind: "hash"; accessToken: string; refreshToken: string }
  | { kind: "implicit" };

export function emailConfirmationRedirect() {
  if (typeof window !== "undefined" && window.location.origin) {
    return `${window.location.origin}/auth/callback`;
  }
  return FALLBACK_CONFIRM_URL;
}

export function searchHasAuthError(params: Record<string, string | string[] | undefined>) {
  return ["error", "error_code", "error_description"].some((key) => {
    const value = params[key];
    return typeof value === "string" ? value.length > 0 : Array.isArray(value) && value.some(Boolean);
  });
}

export function asEmailOtpType(value: string | null): ConfirmOtpType {
  if (value && (EMAIL_OTP_TYPES as readonly string[]).includes(value)) return value as ConfirmOtpType;
  return "signup";
}

function param(params: URLSearchParams, key: string) {
  const value = params.get(key);
  return value && value.trim() ? value : null;
}

/** Every shape a Supabase confirmation email can land with, including hash tokens a server route cannot see. */
export function readConfirmLink(search: string, hash: string): ConfirmLink {
  const query = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const fragment = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const error =
    param(query, "error") ||
    param(query, "error_code") ||
    param(query, "error_description") ||
    param(fragment, "error") ||
    param(fragment, "error_code") ||
    param(fragment, "error_description");
  if (error) return { kind: "error" };

  const accessToken = param(fragment, "access_token") || param(query, "access_token");
  const refreshToken = param(fragment, "refresh_token") || param(query, "refresh_token");
  if (accessToken && refreshToken) return { kind: "hash", accessToken, refreshToken };

  const tokenHash = param(query, "token_hash") || param(fragment, "token_hash");
  if (tokenHash) return { kind: "otp", tokenHash, type: asEmailOtpType(param(query, "type") || param(fragment, "type")) };

  const code = param(query, "code");
  if (code) return { kind: "code", code };

  return { kind: "implicit" };
}

type AuthFailure = { message?: string; code?: string | null; name?: string };

/**
 * A missing PKCE verifier means the link was opened in a different browser
 * (iPhone Mail) after Supabase already confirmed the email. That is success.
 * Expired and already-used links are the only failures we surface.
 */
export function confirmationFailed(error: AuthFailure) {
  const name = error.name ?? "";
  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  if (
    name === "AuthPKCECodeVerifierMissingError" ||
    code === "pkce_code_verifier_not_found" ||
    message.includes("code verifier") ||
    message.includes("code_verifier") ||
    message.includes("pkce")
  ) {
    return false;
  }
  return (
    message.includes("expired") ||
    message.includes("invalid") ||
    message.includes("already") ||
    code.includes("otp_expired") ||
    code.includes("access_denied") ||
    code.includes("validation_failed")
  );
}
