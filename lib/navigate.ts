/** Same-origin path only. Rejects protocol-relative and backslash tricks. */
export function safeInternalPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (value.includes("://") || value.includes("\\")) return null;
  return value;
}

/** Full document navigation. Soft router.push/replace keeps a stale App Router cache on iOS Safari. */
export function hardNavigate(href: string) {
  if (typeof window === "undefined") return;
  const next = new URL(href, window.location.origin);
  const current = window.location.pathname + window.location.search;
  const target = next.pathname + next.search;
  if (current === target) return;
  window.location.assign(target);
}
