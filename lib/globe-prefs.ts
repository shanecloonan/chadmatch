import { ageFromYear } from "@/lib/format";
import { countryByIso, isGlobeRegion, type GlobeRegionId } from "@/lib/globe-regions";
import { normalizeInterest, type GlobeChatMode, type GlobeGender, type GlobeLocMode, type GlobePrefGender } from "@/lib/globe-match";
import type { Gender } from "@/lib/types";

const STORAGE_KEY = "cm-globe-prefs";
const GUEST_KEY = "cm-globe-guest";

export type GlobePreferences = {
  mode: GlobeChatMode;
  selfGender: GlobeGender;
  selfAge: number;
  prefGender: GlobePrefGender;
  ageMin: number;
  ageMax: number;
  locMode: GlobeLocMode;
  region: GlobeRegionId | null;
  countries: string[];
  interests: string[];
};

export const DEFAULT_GLOBE_PREFS: GlobePreferences = {
  mode: "anonymous",
  selfGender: "male",
  selfAge: 25,
  prefGender: "any",
  ageMin: 18,
  ageMax: 45,
  locMode: "worldwide",
  region: null,
  countries: [],
  interests: [],
};

export function clampAge(value: number) {
  if (!Number.isFinite(value)) return 25;
  return Math.min(99, Math.max(18, Math.round(value)));
}

export function orderedAges(min: number, max: number) {
  const ageMin = clampAge(min);
  const ageMax = clampAge(max);
  return ageMin <= ageMax ? { ageMin, ageMax } : { ageMin: ageMax, ageMax: ageMin };
}

function cleanInterests(value: unknown) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const interests: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const tag = normalizeInterest(item);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    interests.push(tag);
    if (interests.length >= 10) break;
  }
  return interests;
}

function cleanCountries(value: unknown) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const countries: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const country = countryByIso(item);
    if (!country || seen.has(country.iso)) continue;
    seen.add(country.iso);
    countries.push(country.iso);
  }
  return countries;
}

export function sanitizePrefs(input: unknown): GlobePreferences {
  const row = input && typeof input === "object" ? (input as Partial<GlobePreferences>) : {};
  const ages = orderedAges(typeof row.ageMin === "number" ? row.ageMin : DEFAULT_GLOBE_PREFS.ageMin, typeof row.ageMax === "number" ? row.ageMax : DEFAULT_GLOBE_PREFS.ageMax);
  return {
    mode: row.mode === "verified" ? "verified" : "anonymous",
    selfGender: row.selfGender === "female" ? "female" : "male",
    selfAge: clampAge(typeof row.selfAge === "number" ? row.selfAge : DEFAULT_GLOBE_PREFS.selfAge),
    prefGender: row.prefGender === "male" || row.prefGender === "female" ? row.prefGender : "any",
    ageMin: ages.ageMin,
    ageMax: ages.ageMax,
    locMode: row.locMode === "region" || row.locMode === "countries" ? row.locMode : "worldwide",
    region: typeof row.region === "string" && isGlobeRegion(row.region) ? row.region : null,
    countries: cleanCountries(row.countries),
    interests: cleanInterests(row.interests),
  };
}

export function loadLocalPrefs() {
  if (typeof window === "undefined") return DEFAULT_GLOBE_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GLOBE_PREFS;
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return DEFAULT_GLOBE_PREFS;
  }
}

export function saveLocalPrefs(prefs: GlobePreferences) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizePrefs(prefs)));
}

export function guestSessionId() {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(GUEST_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const next = crypto.randomUUID();
  window.localStorage.setItem(GUEST_KEY, next);
  return next;
}

export function genderFromProfile(gender: Gender | null | undefined): GlobeGender | null {
  if (gender === "woman") return "female";
  if (gender === "man") return "male";
  return null;
}

export function prefsFromProfile(
  profile: { gender: Gender | null; birth_year: number | null } | null | undefined,
  prefs: GlobePreferences,
) {
  if (!profile) return prefs;
  const next = { ...prefs };
  const gender = genderFromProfile(profile.gender);
  if (gender) next.selfGender = gender;
  const age = ageFromYear(profile.birth_year);
  if (age != null) next.selfAge = clampAge(age);
  return next;
}

export type GlobePreferenceRow = {
  mode: string | null;
  pref_gender: string | null;
  age_min: number | null;
  age_max: number | null;
  loc_mode: string | null;
  selected_region: string | null;
  selected_countries: string[] | null;
  interests: string[] | null;
};

export function prefsFromRow(row: GlobePreferenceRow | null | undefined, base: GlobePreferences) {
  if (!row) return base;
  return sanitizePrefs({
    ...base,
    mode: row.mode,
    prefGender: row.pref_gender,
    ageMin: row.age_min ?? base.ageMin,
    ageMax: row.age_max ?? base.ageMax,
    locMode: row.loc_mode,
    region: row.selected_region,
    countries: row.selected_countries ?? [],
    interests: row.interests ?? [],
  });
}

export function rowFromPrefs(userId: string, prefs: GlobePreferences) {
  const clean = sanitizePrefs(prefs);
  return {
    user_id: userId,
    mode: clean.mode,
    pref_gender: clean.prefGender,
    age_min: clean.ageMin,
    age_max: clean.ageMax,
    loc_mode: clean.locMode,
    selected_region: clean.region,
    selected_countries: clean.countries,
    interests: clean.interests,
    updated_at: new Date().toISOString(),
  };
}

export function addInterest(interests: string[], raw: string) {
  const tag = normalizeInterest(raw);
  if (!tag) return { interests, status: "empty" as const };
  if (interests.includes(tag) || interests.length >= 10) return { interests, status: "full" as const };
  return { interests: [...interests, tag], status: "added" as const };
}
