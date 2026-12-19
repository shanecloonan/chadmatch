import { countriesInRegion, countryByIso, isGlobeRegion, type GlobeRegionId } from "@/lib/globe-regions";

export type GlobeGender = "male" | "female";
export type GlobePrefGender = "any" | "male" | "female";
export type GlobeChatMode = "anonymous" | "verified";
export type GlobeLocMode = "worldwide" | "region" | "countries";
export type GlobePhase = "idle" | "waiting" | "busy";

export type GlobeSeeker = {
  id: string;
  mode: GlobeChatMode;
  gender: GlobeGender;
  age: number;
  prefGender: GlobePrefGender;
  ageMin: number;
  ageMax: number;
  locMode: GlobeLocMode;
  region: GlobeRegionId | null;
  countries: string[];
  interests: string[];
  waitingSince: number;
  skipped: string[];
  phase: GlobePhase;
  signedIn: boolean;
  hasProfile: boolean;
};

const MODES = new Set<GlobeChatMode>(["anonymous", "verified"]);
const GENDERS = new Set<GlobeGender>(["male", "female"]);
const PREFS = new Set<GlobePrefGender>(["any", "male", "female"]);
const LOCS = new Set<GlobeLocMode>(["worldwide", "region", "countries"]);
const PHASES = new Set<GlobePhase>(["idle", "waiting", "busy"]);

export function normalizeInterest(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 24);
}

export function sharedInterestCount(left: readonly string[], right: readonly string[]) {
  const theirs = new Set(right.map(normalizeInterest).filter(Boolean));
  const seen = new Set<string>();
  let count = 0;
  for (const tag of left) {
    const key = normalizeInterest(tag);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (theirs.has(key)) count += 1;
  }
  return count;
}

function bounded(value: unknown, min: number, max: number) {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(number)) return null;
  const rounded = Math.round(number);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function placeSet(seeker: Pick<GlobeSeeker, "locMode" | "region" | "countries">): Set<string> | null {
  if (seeker.locMode === "worldwide") return null;
  if (seeker.locMode === "region") {
    if (!seeker.region || !isGlobeRegion(seeker.region)) return new Set();
    return new Set(countriesInRegion(seeker.region).map((item) => item.iso));
  }
  return new Set(seeker.countries.map((iso) => iso.toUpperCase()).filter((iso) => countryByIso(iso)));
}

/** True when each person's world filter includes somewhere the other is willing to meet. */
export function placesOverlap(
  left: Pick<GlobeSeeker, "locMode" | "region" | "countries">,
  right: Pick<GlobeSeeker, "locMode" | "region" | "countries">,
) {
  const a = placeSet(left);
  const b = placeSet(right);
  if (a == null && b == null) return true;
  if (a == null) return b != null && b.size > 0;
  if (b == null) return a.size > 0;
  for (const iso of a) if (b.has(iso)) return true;
  return false;
}

export function wantsGender(pref: GlobePrefGender, gender: GlobeGender) {
  return pref === "any" || pref === gender;
}

/** Gender, age, world, mode, and skip filters. Phase is checked separately. */
export function filtersMatch(left: GlobeSeeker, right: GlobeSeeker) {
  if (left.id === right.id) return false;
  if (left.mode !== right.mode) return false;
  if (left.skipped.includes(right.id) || right.skipped.includes(left.id)) return false;
  if (!wantsGender(left.prefGender, right.gender) || !wantsGender(right.prefGender, left.gender)) return false;
  if (right.age < left.ageMin || right.age > left.ageMax) return false;
  if (left.age < right.ageMin || left.age > right.ageMax) return false;
  return placesOverlap(left, right);
}

export function compatible(left: GlobeSeeker, right: GlobeSeeker) {
  return left.phase === "waiting" && right.phase === "waiting" && filtersMatch(left, right);
}

/** Higher shared-interest overlap, then the person who has waited longer, then id. */
export function comparePartners(self: GlobeSeeker, left: GlobeSeeker, right: GlobeSeeker) {
  const byInterest = sharedInterestCount(self.interests, right.interests) - sharedInterestCount(self.interests, left.interests);
  if (byInterest !== 0) return byInterest;
  if (left.waitingSince !== right.waitingSince) return left.waitingSince - right.waitingSince;
  if (left.id === right.id) return 0;
  return left.id < right.id ? -1 : 1;
}

export function rankPartners(self: GlobeSeeker, pool: readonly GlobeSeeker[]) {
  return pool.filter((other) => compatible(self, other)).sort((left, right) => comparePartners(self, left, right));
}

/**
 * The lower id sends the room invite.
 * Strict mode only invites a mutual first choice.
 * Relaxed mode, after a short wait, invites the best person this client is allowed to invite.
 * If our own first choice is a lower id, we wait for them instead of inviting someone else.
 */
export function partnerToInvite(self: GlobeSeeker, pool: readonly GlobeSeeker[], relaxed: boolean) {
  const ranked = rankPartners(self, pool);
  const best = ranked[0];
  if (!best) return null;
  if (best.id < self.id) {
    const theirBest = rankPartners(best, pool)[0];
    if (!relaxed || theirBest?.id === self.id) return null;
  }
  for (const other of ranked) {
    if (!(self.id < other.id)) continue;
    if (!relaxed) {
      const theirBest = rankPartners(other, pool)[0];
      if (theirBest?.id !== self.id) continue;
    }
    return other;
  }
  return null;
}

export function shouldAcceptInvite(self: GlobeSeeker, inviter: GlobeSeeker, pool: readonly GlobeSeeker[], relaxed: boolean) {
  if (!(inviter.id < self.id)) return false;
  if (!compatible(self, inviter)) return false;
  const best = rankPartners(self, pool)[0];
  if (!best) return false;
  if (best.id === inviter.id) return true;
  if (!relaxed) return false;
  if (best.id < self.id) {
    const theirBest = rankPartners(best, pool)[0];
    if (theirBest?.id === self.id) return false;
  }
  return true;
}

export function makeRoomId(leftId: string, rightId: string, salt: number) {
  const [left, right] = leftId < rightId ? [leftId, rightId] : [rightId, leftId];
  return `g:${left}:${right}:${salt}`;
}

export function seekerFromPrefs(
  id: string,
  prefs: {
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
  },
  extra: { phase: GlobePhase; waitingSince: number; skipped: string[]; signedIn: boolean; hasProfile: boolean },
): GlobeSeeker {
  return {
    id,
    mode: prefs.mode,
    gender: prefs.selfGender,
    age: prefs.selfAge,
    prefGender: prefs.prefGender,
    ageMin: prefs.ageMin,
    ageMax: prefs.ageMax,
    locMode: prefs.locMode,
    region: prefs.region,
    countries: prefs.countries,
    interests: prefs.interests,
    waitingSince: extra.waitingSince,
    skipped: extra.skipped,
    phase: extra.phase,
    signedIn: extra.signedIn,
    hasProfile: extra.hasProfile,
  };
}

export function coerceSeeker(id: string, raw: unknown): GlobeSeeker | null {
  if (!id || !raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (!MODES.has(row.mode as GlobeChatMode)) return null;
  if (!GENDERS.has(row.gender as GlobeGender)) return null;
  if (!PREFS.has(row.prefGender as GlobePrefGender)) return null;
  if (!LOCS.has(row.locMode as GlobeLocMode)) return null;
  if (!PHASES.has(row.phase as GlobePhase)) return null;
  const age = bounded(row.age, 18, 99);
  const ageMin = bounded(row.ageMin, 18, 99);
  const ageMax = bounded(row.ageMax, 18, 99);
  if (age == null || ageMin == null || ageMax == null || ageMax < ageMin) return null;
  const waitingSince = typeof row.waitingSince === "number" && Number.isFinite(row.waitingSince) ? row.waitingSince : 0;
  const region = typeof row.region === "string" && isGlobeRegion(row.region) ? row.region : null;
  const countries = Array.isArray(row.countries)
    ? row.countries
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.toUpperCase())
        .filter((item) => countryByIso(item))
        .slice(0, 40)
    : [];
  const interests = Array.isArray(row.interests)
    ? row.interests
        .filter((item): item is string => typeof item === "string")
        .map(normalizeInterest)
        .filter(Boolean)
        .slice(0, 10)
    : [];
  const skipped = Array.isArray(row.skipped) ? row.skipped.filter((item): item is string => typeof item === "string").slice(0, 4) : [];
  return {
    id,
    mode: row.mode as GlobeChatMode,
    gender: row.gender as GlobeGender,
    age,
    prefGender: row.prefGender as GlobePrefGender,
    ageMin,
    ageMax,
    locMode: row.locMode as GlobeLocMode,
    region,
    countries,
    interests,
    waitingSince,
    skipped,
    phase: row.phase as GlobePhase,
    signedIn: row.signedIn === true,
    hasProfile: row.hasProfile === true,
  };
}

export type GlobeFaceCard = {
  id: string;
  display_name: string | null;
  gender: string | null;
  birth_year: number | null;
  city: string | null;
  region: string | null;
  avatar_path: string | null;
  scan_verified: boolean;
  score_visibility: "public" | "private" | null;
  peoples_score: number | null;
  peoples_vote_count: number | null;
  post_call_score: number | null;
  post_call_vote_count: number | null;
  public_feed_opt_in: boolean;
  public_score: number | null;
  public_vote_count: number | null;
};

export function coerceFaceCard(raw: unknown): GlobeFaceCard | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== "string") return null;
  const score = typeof row.peoples_score === "number" ? row.peoples_score : typeof row.peoples_score === "string" ? Number(row.peoples_score) : null;
  return {
    id: row.id,
    display_name: typeof row.display_name === "string" ? row.display_name : null,
    gender: typeof row.gender === "string" ? row.gender : null,
    birth_year: typeof row.birth_year === "number" ? row.birth_year : null,
    city: typeof row.city === "string" ? row.city : null,
    region: typeof row.region === "string" ? row.region : null,
    avatar_path: typeof row.avatar_path === "string" ? row.avatar_path : null,
    scan_verified: row.scan_verified === true,
    score_visibility: row.score_visibility === "public" || row.score_visibility === "private" ? row.score_visibility : null,
    peoples_score: score != null && Number.isFinite(score) ? score : null,
    peoples_vote_count: typeof row.peoples_vote_count === "number" ? row.peoples_vote_count : Number(row.peoples_vote_count ?? 0) || null,
    post_call_score: typeof row.post_call_score === "number" ? row.post_call_score : typeof row.post_call_score === "string" ? Number(row.post_call_score) : null,
    post_call_vote_count: typeof row.post_call_vote_count === "number" ? row.post_call_vote_count : Number(row.post_call_vote_count ?? 0) || 0,
    public_feed_opt_in: row.public_feed_opt_in === true,
    public_score: typeof row.public_score === "number" ? row.public_score : typeof row.public_score === "string" ? Number(row.public_score) : null,
    public_vote_count: typeof row.public_vote_count === "number" ? row.public_vote_count : Number(row.public_vote_count ?? 0) || 0,
  };
}

export function firstName(displayName: string | null | undefined, fallback: string) {
  const token = displayName?.trim().split(/\s+/)[0];
  return token || fallback;
}
