export type Gender = "man" | "woman";
export type ScoreVisibility = "public" | "private";
export type AdmissionStatus = "pending_scan" | "admitted" | "waitlisted";
export type ActiveMode = "auto" | "swipe";
export type MatchMode = ActiveMode | "globe";
export type DiscoverTab = ActiveMode | "rate";

export type Profile = {
  id: string;
  display_name: string | null;
  gender: Gender | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  lat: number | null;
  lng: number | null;
  bio: string | null;
  height_cm: number | null;
  weight_lbs: number | null;
  latest_score: number | null;
  percentile: number | null;
  admission_status: AdmissionStatus;
  scan_verified: boolean;
  last_scan_at: string | null;
  scan_expires_at: string | null;
  avatar_path: string | null;
  scan_video_path: string | null;
  extra_photo_paths: string[];
  active_mode: ActiveMode;
  score_visibility: ScoreVisibility;
  peoples_score: number | null;
  peoples_vote_count: number;
  post_call_score: number | null;
  post_call_vote_count: number;
  initial_self_score: number | null;
  after_dark_enabled: boolean;
  after_dark_alias: string | null;
  after_dark_headline: string | null;
  after_dark_photo_path: string | null;
  after_dark_score: number | null;
  after_dark_vote_count: number;
  after_dark_linked: boolean;
  public_feed_opt_in: boolean;
  public_score: number | null;
  public_vote_count: number;
  created_at: string;
  updated_at: string;
};

export type DiscoverProfile = {
  id: string;
  display_name: string | null;
  gender: Gender | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  bio: string | null;
  height_cm: number | null;
  weight_lbs: number | null;
  avatar_path: string | null;
  scan_video_path: string | null;
  extra_photo_paths: string[] | null;
  score_visibility: ScoreVisibility | null;
  latest_score: number | null;
  percentile: number | null;
  last_scan_at: string | null;
  peoples_score: number | null;
  peoples_vote_count: number | null;
  my_vote: number | null;
  distance_miles: number | null;
  post_call_score: number | null;
  post_call_vote_count: number | null;
  after_dark_linked: boolean | null;
  after_dark_alias: string | null;
  after_dark_headline: string | null;
  after_dark_photo_path: string | null;
  after_dark_score: number | null;
  after_dark_vote_count: number | null;
  yes_count: number | null;
  no_count: number | null;
  public_feed_opt_in?: boolean | null;
  public_score?: number | null;
  public_vote_count?: number | null;
};

export type SwipeCounts = {
  yes_count: number | null;
  no_count: number | null;
};

export type MatchRow = {
  id: string;
  user_a: string;
  user_b: string;
  mode: MatchMode;
  score_delta: number | null;
  status: "active" | "unmatched" | "expired";
  created_at: string;
  video_call_deadline_at: string | null;
  video_call_completed_at: string | null;
};

export type MatchCallRow = {
  id: string;
  match_id: string;
  started_by: string;
  started_at: string;
  connected_at: string | null;
  ended_at: string | null;
  ended_by: string | null;
};

export type PendingCallRating = {
  call_id: string;
  match_id: string;
  partner_id: string;
  partner_name: string | null;
};

export type MessageRow = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string | null;
  image_path: string | null;
  reply_to_id: string | null;
  created_at: string;
};

export type ReactionRow = {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
};

export type LoungeMessage = {
  id: string;
  sender_id: string;
  sender_name: string | null;
  sender_gender: string | null;
  sender_city: string | null;
  sender_avatar_path: string | null;
  sender_score: number | null;
  sender_score_visibility: ScoreVisibility | null;
  body: string;
  reply_to_id: string | null;
  created_at: string;
};

export type AfterDarkProfile = {
  id: string;
  alias: string | null;
  gender: Gender | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  after_dark_headline: string | null;
  after_dark_photo_path: string | null;
  after_dark_score: number | null;
  after_dark_vote_count: number | null;
  my_vote: number | null;
  distance_miles: number | null;
};

export type AfterDarkMatch = {
  match_id: string;
  partner_id: string;
  created_at: string;
  alias: string | null;
  gender: Gender | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  after_dark_headline: string | null;
  after_dark_photo_path: string | null;
  after_dark_score: number | null;
  after_dark_vote_count: number | null;
  distance_miles: number | null;
  my_revealed: boolean;
  their_revealed: boolean;
  both_revealed: boolean;
  revealed_display_name: string | null;
  revealed_avatar_path: string | null;
  revealed_bio: string | null;
  revealed_height_cm: number | null;
  revealed_weight_lbs: number | null;
  revealed_latest_score: number | null;
  revealed_peoples_score: number | null;
  revealed_peoples_vote_count: number | null;
  revealed_post_call_score: number | null;
  revealed_post_call_vote_count: number | null;
  revealed_public_feed_opt_in: boolean | null;
  revealed_public_score: number | null;
  revealed_public_vote_count: number | null;
};

export type AfterDarkMessage = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export const PROFILE_COLUMNS =
  "id, display_name, gender, birth_year, city, region, lat, lng, bio, height_cm, weight_lbs, latest_score, percentile, admission_status, scan_verified, last_scan_at, scan_expires_at, avatar_path, scan_video_path, extra_photo_paths, active_mode, score_visibility, peoples_score, peoples_vote_count, post_call_score, post_call_vote_count, initial_self_score, after_dark_enabled, after_dark_alias, after_dark_headline, after_dark_photo_path, after_dark_score, after_dark_vote_count, after_dark_linked, public_feed_opt_in, public_score, public_vote_count, created_at, updated_at";

export const MATCH_COLUMNS =
  "id, user_a, user_b, mode, score_delta, status, created_at, video_call_deadline_at, video_call_completed_at";
