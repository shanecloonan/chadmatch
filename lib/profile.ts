import { num } from "@/lib/format";
import type { DiscoverProfile, Profile } from "@/lib/types";

export function normalizeProfile(row: Profile): Profile {
  return {
    ...row,
    latest_score: num(row.latest_score),
    percentile: num(row.percentile),
    peoples_score: num(row.peoples_score),
    peoples_vote_count: Number(row.peoples_vote_count ?? 0),
    lat: num(row.lat),
    lng: num(row.lng),
    weight_lbs: row.weight_lbs == null ? null : Number(row.weight_lbs),
    height_cm: row.height_cm == null ? null : Number(row.height_cm),
    extra_photo_paths: Array.isArray(row.extra_photo_paths) ? row.extra_photo_paths.slice(0, 3) : [],
  };
}

export function normalizeDiscover(row: DiscoverProfile): DiscoverProfile {
  return {
    ...row,
    latest_score: num(row.latest_score),
    percentile: num(row.percentile),
    peoples_score: num(row.peoples_score),
    peoples_vote_count: row.peoples_vote_count == null ? null : Number(row.peoples_vote_count),
    my_vote: num(row.my_vote),
    distance_miles: row.distance_miles == null ? null : Number(row.distance_miles),
    height_cm: row.height_cm == null ? null : Number(row.height_cm),
    weight_lbs: row.weight_lbs == null ? null : Number(row.weight_lbs),
    extra_photo_paths: Array.isArray(row.extra_photo_paths) ? row.extra_photo_paths.filter(Boolean).slice(0, 3) : [],
    audit_total: row.audit_total == null ? 0 : Number(row.audit_total),
    height_accurate: Number(row.height_accurate ?? 0),
    height_shorter: Number(row.height_shorter ?? 0),
    height_taller: Number(row.height_taller ?? 0),
    weight_accurate: Number(row.weight_accurate ?? 0),
    weight_heavier: Number(row.weight_heavier ?? 0),
    weight_lighter: Number(row.weight_lighter ?? 0),
  };
}

export function isAdmitted(profile: Profile | null | undefined) {
  if (!profile?.scan_verified || profile.admission_status !== "admitted" || !profile.scan_expires_at) return false;
  return new Date(profile.scan_expires_at).getTime() > Date.now();
}

export function profileComplete(profile: Profile | null | undefined) {
  return Boolean(
    profile?.display_name &&
      profile.gender &&
      profile.birth_year &&
      profile.city &&
      profile.region &&
      profile.height_cm &&
      profile.weight_lbs,
  );
}

export function destination(profile: Profile | null) {
  if (!profileComplete(profile)) return "/onboarding";
  if (!isAdmitted(profile)) return "/scan";
  return "/discover";
}
