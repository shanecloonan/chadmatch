/** Full document navigation. Soft router.push/replace keeps a stale App Router cache on iOS Safari. */
export function hardNavigate(href: string) {
  if (typeof window === "undefined") return;
  const next = new URL(href, window.location.origin);
  const current = window.location.pathname + window.location.search;
  const target = next.pathname + next.search;
  if (current === target) return;
  window.location.assign(target);
}
