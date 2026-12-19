import { createHash, randomUUID } from "crypto";
import type { NextRequest, NextResponse } from "next/server";
import { num } from "@/lib/format";
import type { Gender } from "@/lib/types";

export const PUBLIC_FEED_COOKIE = "rm_pub_dev";
export const PUBLIC_FEED_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type PublicFeedRow = {
  id: string;
  display_name: string | null;
  gender: string | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  bio: string | null;
  avatar_path: string | null;
  scan_video_path: string | null;
  public_score: number | string | null;
  public_vote_count: number | string | null;
  already_voted: boolean | null;
  my_score: number | string | null;
  score_visibility?: string | null;
  peoples_score?: number | string | null;
  peoples_vote_count?: number | string | null;
  post_call_score?: number | string | null;
  post_call_vote_count?: number | string | null;
};

export type PublicFeedProfile = {
  id: string;
  display_name: string | null;
  gender: Gender | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  bio: string | null;
  video_url: string | null;
  poster_url: string | null;
  public_score: number | null;
  public_vote_count: number;
  already_voted: boolean;
  my_score: number | null;
  score_visibility: "public" | "private" | null;
  peoples_score: number | null;
  peoples_vote_count: number;
  post_call_score: number | null;
  post_call_vote_count: number;
};

export type PublicFeedBadge = {
  id: string;
  public_feed_opt_in: boolean;
  public_score: number | null;
  public_vote_count: number;
};

export function isDeviceId(value: string | undefined | null): value is string {
  return Boolean(value && UUID_RE.test(value));
}

export function readDeviceId(request: NextRequest) {
  const existing = request.cookies.get(PUBLIC_FEED_COOKIE)?.value;
  if (isDeviceId(existing)) return { deviceId: existing, issued: false };
  return { deviceId: randomUUID(), issued: true };
}

export function hashDeviceId(deviceId: string, userAgent: string | null) {
  const secret = process.env.PUBLIC_FEED_DEVICE_SECRET || process.env.NEXT_PUBLIC_SUPABASE_URL || "rating-match-public-feed";
  return createHash("sha256").update(`${deviceId}|${userAgent ?? ""}|${secret}`).digest("hex");
}

export function applyDeviceCookie(response: NextResponse, deviceId: string, issued: boolean) {
  if (!issued) return response;
  response.cookies.set(PUBLIC_FEED_COOKIE, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PUBLIC_FEED_COOKIE_MAX_AGE,
  });
  return response;
}

export function asGender(value: string | null | undefined): Gender | null {
  return value === "man" || value === "woman" ? value : null;
}

export function normalizePublicFeedRow(row: PublicFeedRow, media: { video_url: string | null; poster_url: string | null }): PublicFeedProfile {
  return {
    id: row.id,
    display_name: row.display_name?.trim() || null,
    gender: asGender(row.gender),
    birth_year: row.birth_year == null ? null : Number(row.birth_year),
    city: row.city?.trim() || null,
    region: row.region?.trim() || null,
    bio: row.bio?.trim() || null,
    video_url: media.video_url,
    poster_url: media.poster_url,
    public_score: num(row.public_score),
    public_vote_count: Number(row.public_vote_count ?? 0),
    already_voted: Boolean(row.already_voted),
    my_score: num(row.my_score),
    score_visibility: row.score_visibility === "private" ? "private" : row.score_visibility === "public" ? "public" : null,
    peoples_score: num(row.peoples_score),
    peoples_vote_count: Number(row.peoples_vote_count ?? 0),
    post_call_score: num(row.post_call_score),
    post_call_vote_count: Number(row.post_call_vote_count ?? 0),
  };
}

export function normalizeBadge(row: { id?: string; public_score?: number | string | null; public_vote_count?: number | string | null }): PublicFeedBadge | null {
  if (!row.id) return null;
  return {
    id: row.id,
    public_feed_opt_in: true,
    public_score: num(row.public_score),
    public_vote_count: Number(row.public_vote_count ?? 0),
  };
}
