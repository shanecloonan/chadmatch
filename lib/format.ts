import { catalogDefault, defaultCopy, type CopyFn, type SiteCopyKey } from "@/lib/site-copy";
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

export function formatStature(cm: number | null | undefined, lbs: number | null | undefined, t: CopyFn = defaultCopy) {
  const height = formatHeight(cm);
  const weight = lbs ? t("shared.pounds", { n: lbs }) : null;
  if (height && weight) return t("shared.statureBoth", { height, weight });
  return height || weight || "";
}

function traitPhrase(t: CopyFn, labelKey: SiteCopyKey, accurate: number, low: number, high: number, lowKey: SiteCopyKey, highKey: SiteCopyKey, total: number) {
  const label = t(labelKey);
  if (low > accurate && low >= high) return t("shared.audit.line", { label, detail: t(lowKey) });
  if (high > accurate && high > low) return t("shared.audit.line", { label, detail: t(highKey) });
  return t("shared.audit.accurate", { label, percent: Math.round((accurate / Math.max(total, 1)) * 100) });
}

export function auditSummary(audit: AuditCounts, t: CopyFn = defaultCopy) {
  const total = audit.audit_total ?? 0;
  if (total <= 0) return null;
  const height = traitPhrase(t, "shared.audit.height", audit.height_accurate ?? 0, audit.height_shorter ?? 0, audit.height_taller ?? 0, "shared.audit.shorter", "shared.audit.taller", total);
  const weight = traitPhrase(t, "shared.audit.weight", audit.weight_accurate ?? 0, audit.weight_lighter ?? 0, audit.weight_heavier ?? 0, "shared.audit.lighter", "shared.audit.heavier", total);
  return t("shared.audit.summary", { height, weight, total, checks: t(total === 1 ? "shared.audit.check" : "shared.audit.checks") });
}

export function formatPlace(city?: string | null, region?: string | null) {
  return [city, region].filter(Boolean).join(", ");
}

export function distanceLabel(miles: number | null | undefined, city?: string | null, region?: string | null, t: CopyFn = defaultCopy) {
  if (miles == null) return formatPlace(city, region) || t("shared.cityNotShared");
  if (miles <= 2) return t("shared.aboutTwoMiles");
  return t("shared.milesAway", { miles });
}

export type DistanceBand = "nearby" | "local" | "metro" | "further";

export function distanceBand(miles: number | null | undefined): DistanceBand {
  if (miles == null || miles > 50) return "further";
  if (miles <= 10) return "nearby";
  if (miles <= 25) return "local";
  return "metro";
}

export const BAND_LABEL: Record<DistanceBand, string> = {
  nearby: catalogDefault("discover.band.nearby"),
  local: catalogDefault("discover.band.local"),
  metro: catalogDefault("discover.band.metro"),
  further: catalogDefault("discover.band.further"),
};

export const BAND_COPY: Record<DistanceBand, SiteCopyKey> = {
  nearby: "discover.band.nearby",
  local: "discover.band.local",
  metro: "discover.band.metro",
  further: "discover.band.further",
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

export function formatUnlockDate(date: Date) {
  const datePart = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
  return `${datePart} at ${timePart}`;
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

export function formatWhen(iso: string, t: CopyFn = defaultCopy) {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  if (diff < 60_000) return t("shared.justNow");
  if (diff < 3_600_000) return t("shared.minutesShort", { n: Math.floor(diff / 60_000) });
  if (diff < 86_400_000) return t("shared.hoursShort", { n: Math.floor(diff / 3_600_000) });
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const KNOWN_ERRORS = {
  "The clip took too long to load.": "scan.err.clipSlow",
  "Could not read that clip.": "scan.err.clipRead",
  "Could not capture the poster": "scan.err.poster",
  "Face check couldn't load": "scan.err.faceLoad",
} as const satisfies Record<string, SiteCopyKey>;

export function errorText(error: unknown, t: CopyFn = defaultCopy) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string" && error.message) {
    if (Object.prototype.hasOwnProperty.call(KNOWN_ERRORS, error.message)) {
      return t(KNOWN_ERRORS[error.message as keyof typeof KNOWN_ERRORS]);
    }
    return error.message;
  }
  return t("shared.errorGeneric");
}

export function pairIds(a: string, b: string) {
  return a < b ? { user_a: a, user_b: b } : { user_a: b, user_b: a };
}

export function personAgeLine(person: Pick<DiscoverProfile, "birth_year" | "city" | "region" | "distance_miles">, t: CopyFn = defaultCopy) {
  return [ageFromYear(person.birth_year), distanceLabel(person.distance_miles, person.city, person.region, t)].filter(Boolean).join(" · ");
}

export function auditUnlock(createdAt: string, t: CopyFn = defaultCopy) {
  const remaining = new Date(createdAt).getTime() + 7 * 86_400_000 - Date.now();
  if (remaining <= 0) return { open: true, label: t("matches.audit.open") };
  const days = Math.max(1, Math.ceil(remaining / 86_400_000));
  return { open: false, label: t(days === 1 ? "matches.audit.unlockOne" : "matches.audit.unlockMany", { days }) };
}
