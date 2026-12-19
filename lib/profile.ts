import { num } from "@/lib/format";
import type { AfterDarkMatch, AfterDarkProfile, DiscoverProfile, Gender, Profile, SwipeCounts } from "@/lib/types";

export function normalizeProfile(row: Profile): Profile {
  return {
    ...row,
    latest_score: num(row.latest_score),
    percentile: num(row.percentile),
    peoples_score: num(row.peoples_score),
    peoples_vote_count: Number(row.peoples_vote_count ?? 0),
    post_call_score: num(row.post_call_score),
    post_call_vote_count: Number(row.post_call_vote_count ?? 0),
    lat: num(row.lat),
    lng: num(row.lng),
    weight_lbs: row.weight_lbs == null ? null : Number(row.weight_lbs),
    height_cm: row.height_cm == null ? null : Number(row.height_cm),
    scan_video_path: row.scan_video_path || null,
    extra_photo_paths: Array.isArray(row.extra_photo_paths) ? row.extra_photo_paths.slice(0, 3) : [],
    initial_self_score: num(row.initial_self_score),
    after_dark_enabled: Boolean(row.after_dark_enabled),
    after_dark_linked: Boolean(row.after_dark_linked),
    after_dark_alias: row.after_dark_alias?.trim() || null,
    after_dark_headline: row.after_dark_headline?.trim() || null,
    after_dark_photo_path: row.after_dark_photo_path || null,
    after_dark_score: num(row.after_dark_score),
    after_dark_vote_count: Number(row.after_dark_vote_count ?? 0),
    public_feed_opt_in: Boolean(row.public_feed_opt_in),
    public_score: num(row.public_score),
    public_vote_count: Number(row.public_vote_count ?? 0),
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
    scan_video_path: row.scan_video_path || null,
    extra_photo_paths: Array.isArray(row.extra_photo_paths) ? row.extra_photo_paths.filter(Boolean).slice(0, 3) : [],
    post_call_score: num(row.post_call_score),
    post_call_vote_count: row.post_call_vote_count == null ? null : Number(row.post_call_vote_count),
    after_dark_linked: Boolean(row.after_dark_linked),
    after_dark_alias: row.after_dark_alias?.trim() || null,
    after_dark_headline: row.after_dark_headline?.trim() || null,
    after_dark_photo_path: row.after_dark_photo_path || null,
    after_dark_score: num(row.after_dark_score),
    after_dark_vote_count: row.after_dark_vote_count == null ? null : Number(row.after_dark_vote_count),
    yes_count: num(row.yes_count),
    no_count: num(row.no_count),
    public_feed_opt_in: Boolean(row.public_feed_opt_in),
    public_score: num(row.public_score),
    public_vote_count: row.public_vote_count == null ? null : Number(row.public_vote_count),
  };
}

export function normalizeSwipeCounts(data: unknown): SwipeCounts {
  const row = (Array.isArray(data) ? data[0] : data) as Partial<Record<keyof SwipeCounts, unknown>> | null | undefined;
  if (!row || typeof row !== "object") return { yes_count: null, no_count: null };
  return {
    yes_count: num(row.yes_count as number | string | null | undefined),
    no_count: num(row.no_count as number | string | null | undefined),
  };
}

function asGender(value: string | null | undefined): Gender | null {
  return value === "man" || value === "woman" ? value : null;
}

export function normalizeAfterDarkProfile(row: AfterDarkProfile): AfterDarkProfile {
  return {
    ...row,
    gender: asGender(row.gender),
    alias: row.alias?.trim() || null,
    after_dark_headline: row.after_dark_headline?.trim() || null,
    after_dark_photo_path: row.after_dark_photo_path || null,
    after_dark_score: num(row.after_dark_score),
    after_dark_vote_count: row.after_dark_vote_count == null ? null : Number(row.after_dark_vote_count),
    my_vote: num(row.my_vote),
    distance_miles: row.distance_miles == null ? null : Number(row.distance_miles),
    birth_year: row.birth_year == null ? null : Number(row.birth_year),
  };
}

export function normalizeAfterDarkMatch(row: AfterDarkMatch): AfterDarkMatch {
  return {
    ...normalizeAfterDarkProfile({
      id: row.partner_id,
      alias: row.alias,
      gender: row.gender,
      birth_year: row.birth_year,
      city: row.city,
      region: row.region,
      after_dark_headline: row.after_dark_headline,
      after_dark_photo_path: row.after_dark_photo_path,
      after_dark_score: row.after_dark_score,
      after_dark_vote_count: row.after_dark_vote_count,
      my_vote: null,
      distance_miles: row.distance_miles,
    }),
    match_id: row.match_id,
    partner_id: row.partner_id,
    created_at: row.created_at,
    my_revealed: Boolean(row.my_revealed),
    their_revealed: Boolean(row.their_revealed),
    both_revealed: Boolean(row.both_revealed),
    revealed_display_name: row.both_revealed ? row.revealed_display_name : null,
    revealed_avatar_path: row.both_revealed ? row.revealed_avatar_path : null,
    revealed_bio: row.both_revealed ? row.revealed_bio : null,
    revealed_height_cm: row.both_revealed && row.revealed_height_cm != null ? Number(row.revealed_height_cm) : null,
    revealed_weight_lbs: row.both_revealed && row.revealed_weight_lbs != null ? Number(row.revealed_weight_lbs) : null,
    revealed_latest_score: row.both_revealed ? num(row.revealed_latest_score) : null,
    revealed_peoples_score: row.both_revealed ? num(row.revealed_peoples_score) : null,
    revealed_peoples_vote_count: row.both_revealed && row.revealed_peoples_vote_count != null ? Number(row.revealed_peoples_vote_count) : null,
    revealed_post_call_score: row.both_revealed ? num(row.revealed_post_call_score) : null,
    revealed_post_call_vote_count: row.both_revealed && row.revealed_post_call_vote_count != null ? Number(row.revealed_post_call_vote_count) : null,
    revealed_public_feed_opt_in: row.both_revealed ? Boolean(row.revealed_public_feed_opt_in) : false,
    revealed_public_score: row.both_revealed ? num(row.revealed_public_score) : null,
    revealed_public_vote_count: row.both_revealed && row.revealed_public_vote_count != null ? Number(row.revealed_public_vote_count) : null,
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
