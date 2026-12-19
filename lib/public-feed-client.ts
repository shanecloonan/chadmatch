import { createBrowserSupabase } from "@/lib/supabase";
import { normalizeBadge, type PublicFeedBadge } from "@/lib/public-feed";
import type { DiscoverProfile } from "@/lib/types";

export async function attachPublicFeedBadges(people: DiscoverProfile[]) {
  if (!people.length) return people;
  const { data, error } = await createBrowserSupabase().rpc("cm_public_feed_badges", {
    p_ids: people.map((person) => person.id),
  });
  if (error || !Array.isArray(data)) return people;
  const badges = new Map<string, PublicFeedBadge>();
  for (const row of data) {
    const badge = normalizeBadge(row as { id?: string; public_score?: number | string | null; public_vote_count?: number | string | null });
    if (badge) badges.set(badge.id, badge);
  }
  return people.map((person) => {
    const badge = badges.get(person.id);
    if (!badge) return { ...person, public_feed_opt_in: false, public_score: null, public_vote_count: 0 };
    return {
      ...person,
      public_feed_opt_in: true,
      public_score: badge.public_score,
      public_vote_count: badge.public_vote_count,
    };
  });
}
