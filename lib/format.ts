import type { AuditCounts, DiscoverProfile } from "@/lib/types";

export function num(value: number | string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatScore(value: number | string | null | undefined) {
  const n = num(value);
  return n == null ? null : n.toFixed(1);
}

export function ageFromYear(year: number | null | undefined) {
  if (!year) return null;
  return new Date().getFullYear() - year;
}

export function cmToFeetInches(cm: number | null | undefined) {
  if (!cm) return null;
  const total = Math.round(cm / 2.54);
  return { feet: Math.floor(total / 12), inches: total % 12 };
}

export function feetInchesToCm(feet: number, inches: number) {
  return Math.round((feet * 12 + inches) * 2.54);
}

export function formatHeight(cm: number | null | undefined) {
  const parts = cmToFeetInches(cm);
  if (!parts) return null;
  return `${parts.feet}'${parts.inches}"`;
}

export function formatStature(cm: number | null | undefined, lbs: number | null | undefined) {
  return [formatHeight(cm), lbs ? `${lbs} lbs` : null].filter(Boolean).join(" · ");
}

function traitPhrase(label: string, accurate: number, low: number, high: number, lowText: string, highText: string, total: number) {
  if (low > accurate && low >= high) return `${label}: ${lowText}`;
  if (high > accurate && high > low) return `${label}: ${highText}`;
  return `${label}: ${Math.round((accurate / Math.max(total, 1)) * 100)}% accurate`;
}

export function auditSummary(audit: AuditCounts) {
  const total = audit.audit_total ?? 0;
  if (total <= 0) return null;
  const height = traitPhrase("Height", audit.height_accurate ?? 0, audit.height_shorter ?? 0, audit.height_taller ?? 0, "Shorter than stated", "Taller than stated", total);
  const weight = traitPhrase("Weight", audit.weight_accurate ?? 0, audit.weight_lighter ?? 0, audit.weight_heavier ?? 0, "Lighter than stated", "Heavier than stated", total);
  return `${height} · ${weight} (${total} check${total === 1 ? "" : "s"})`;
}

export function formatPlace(city?: string | null, region?: string | null) {
  return [city, region].filter(Boolean).join(", ");
}

export function distanceLabel(miles: number | null | undefined, city?: string | null, region?: string | null) {
  if (miles == null) return formatPlace(city, region) || "City not shared";
  if (miles <= 2) return "~2 mi away";
  return `${miles} mi away`;
}

export type DistanceBand = "nearby" | "local" | "metro" | "further";

export function distanceBand(miles: number | null | undefined): DistanceBand {
  if (miles == null || miles > 50) return "further";
  if (miles <= 10) return "nearby";
  if (miles <= 25) return "local";
  return "metro";
}

export const BAND_LABEL: Record<DistanceBand, string> = {
  nearby: "Nearby · ≤10 mi",
  local: "Local · 10–25 mi",
  metro: "Metro · 25–50 mi",
  further: "Further out",
};

export function groupByDistance<T extends { distance_miles: number | null }>(rows: T[]) {
  const groups: Record<DistanceBand, T[]> = { nearby: [], local: [], metro: [], further: [] };
  for (const row of rows) groups[distanceBand(row.distance_miles)].push(row);
  return (Object.keys(groups) as DistanceBand[])
    .filter((key) => groups[key].length > 0)
    .map((key) => ({ key, label: BAND_LABEL[key], items: groups[key] }));
}

export function milesToKm(miles: number | null) {
  if (miles == null) return 20000;
  return Math.round(miles * 1.609344 * 10) / 10;
}

export function formatDuration(ms: number) {
  if (ms <= 0) return "0m";
  const total = Math.floor(ms / 60000);
  const days = Math.floor(total / (60 * 24));
  const hours = Math.floor((total - days * 24 * 60) / 60);
  const minutes = total % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function dropWindow(now = new Date()) {
  const opens = new Date(now);
  const daysSinceThursday = (opens.getDay() + 3) % 7;
  opens.setDate(opens.getDate() - daysSinceThursday);
  opens.setHours(20, 0, 0, 0);
  const closes = new Date(opens);
  closes.setDate(closes.getDate() + 1);
  closes.setHours(8, 0, 0, 0);
  if (now >= opens && now < closes) return { phase: "open" as const, opens, closes };
  if (now >= closes) {
    opens.setDate(opens.getDate() + 7);
    closes.setDate(closes.getDate() + 7);
  }
  return { phase: "waiting" as const, opens, closes };
}

export function formatWhen(iso: string) {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  if (diff < 60_000) return "now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function errorText(error: unknown) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Something went wrong. Try again.";
}

export function pairIds(a: string, b: string) {
  return a < b ? { user_a: a, user_b: b } : { user_a: b, user_b: a };
}

export function personAgeLine(person: Pick<DiscoverProfile, "birth_year" | "city" | "region" | "distance_miles">) {
  return [ageFromYear(person.birth_year), distanceLabel(person.distance_miles, person.city, person.region)].filter(Boolean).join(" · ");
}

export function auditUnlock(createdAt: string) {
  const remaining = new Date(createdAt).getTime() + 7 * 86_400_000 - Date.now();
  if (remaining <= 0) return { open: true, label: "Reality Audit" };
  const days = Math.max(1, Math.ceil(remaining / 86_400_000));
  return { open: false, label: `Reality Audit unlocks in ${days} day${days === 1 ? "" : "s"}` };
}
