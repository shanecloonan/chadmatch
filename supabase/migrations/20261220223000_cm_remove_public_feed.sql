-- Close unauthenticated public-feed voting. Historical score columns stay in place.

drop policy if exists cm_scans_select_public_feed on storage.objects;

revoke all on function public.cm_public_feed_profiles(text, integer) from public, anon, authenticated;
revoke all on function public.cm_cast_public_rating(uuid, text, numeric) from public, anon, authenticated;
revoke all on function public.cm_public_feed_badges(uuid[]) from public, anon, authenticated;
revoke all on function public.cm_set_public_feed_opt_in(boolean) from public, anon, authenticated;
revoke all on function public.cm_is_public_feed_media(text) from public, anon, authenticated;

grant execute on function public.cm_public_feed_profiles(text, integer) to service_role;
grant execute on function public.cm_cast_public_rating(uuid, text, numeric) to service_role;
grant execute on function public.cm_public_feed_badges(uuid[]) to service_role;
grant execute on function public.cm_set_public_feed_opt_in(boolean) to service_role;
grant execute on function public.cm_is_public_feed_media(text) to service_role;

update public.cm_site_copy
set value = 'Two different /10 physical attractiveness ratings. Video rating is what people initially think when they match with you. Post-call rating is what they give after video chatting live. Both scores and the differential between them are shown publicly. Post-call ratings are enforced: every match must FaceTime within 24 hours of matching, or the match goes away.'
where key = 'home.hero.point.1.line';

update public.cm_site_copy
set value = 'One 20-second live video per month. It must be refreshed every 30 days or the account is deactivated. This shows more of someone’s current physical reality and prevents editing or retaking the video outside the monthly refresh.'
where key = 'home.hero.point.2.line';

update public.cm_site_copy
set value = replace(value, 'Profiles show Members, Public, and Post-call ratings', 'Profiles show Members and Post-call ratings')
where key = 'meta.description';

update public.cm_site_copy
set value = replace(replace(value, 'public rating, ', ''), ', public rating', '')
where key = 'meta.socialDescription';

delete from public.cm_site_copy
where key in (
  'home.nav.feed',
  'home.hero.mode.7.num',
  'home.hero.mode.7.title',
  'home.hero.mode.7.line',
  'home.hero.point.6.title',
  'home.hero.point.6.line',
  'home.hero.point.7.title',
  'home.hero.point.7.line',
  'home.pools.feedNote',
  'home.ratings.public.title',
  'home.ratings.public.body',
  'home.feed.kicker',
  'home.feed.title',
  'home.feed.lede',
  'home.feed.distinct',
  'home.feed.cta',
  'home.map.node.feed.kicker',
  'home.map.node.feed.title',
  'home.map.node.feed.line',
  'nav.publicFeed',
  'ratings.public',
  'ratings.public.off',
  'onboarding.feed.title',
  'onboarding.feed.body'
)
or key like 'feed.%';
