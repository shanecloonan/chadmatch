-- Replace the 7-day height/weight reality audit with a 24-hour post-match
-- video call window, a mandatory post-call rating, and a stored post-call score.

alter table public.cm_profiles
  add column if not exists post_call_score numeric,
  add column if not exists post_call_vote_count integer not null default 0;

alter table public.cm_matches
  add column if not exists video_call_deadline_at timestamptz,
  add column if not exists video_call_completed_at timestamptz;

update public.cm_matches
set video_call_deadline_at = greatest(created_at + interval '24 hours', now() + interval '24 hours')
where video_call_deadline_at is null;

alter table public.cm_matches
  alter column video_call_deadline_at set default (now() + interval '24 hours'),
  alter column video_call_deadline_at set not null;

alter table public.cm_matches drop constraint if exists cm_matches_status_check;
alter table public.cm_matches
  add constraint cm_matches_status_check
  check (status = any (array['active'::text, 'unmatched'::text, 'expired'::text]));

create or replace function cm_private.set_match_video_deadline()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  if new.video_call_deadline_at is null then
    new.video_call_deadline_at := coalesce(new.created_at, now()) + interval '24 hours';
  end if;
  return new;
end;
$$;

drop trigger if exists cm_matches_set_video_deadline on public.cm_matches;
create trigger cm_matches_set_video_deadline
before insert on public.cm_matches
for each row execute function cm_private.set_match_video_deadline();

create table if not exists public.cm_match_calls (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.cm_matches(id) on delete cascade,
  started_by uuid not null references public.cm_profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  connected_at timestamptz,
  ended_at timestamptz,
  ended_by uuid references public.cm_profiles(id) on delete set null
);

create index if not exists cm_match_calls_match_id_idx on public.cm_match_calls (match_id, started_at desc);
create index if not exists cm_match_calls_started_by_idx on public.cm_match_calls (started_by);

create table if not exists public.cm_match_call_ratings (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.cm_match_calls(id) on delete cascade,
  match_id uuid not null references public.cm_matches(id) on delete cascade,
  reviewer_id uuid not null references public.cm_profiles(id) on delete cascade,
  subject_id uuid not null references public.cm_profiles(id) on delete cascade,
  attractiveness_score numeric(3,1) not null,
  profile_matched boolean not null,
  created_at timestamptz not null default now(),
  constraint cm_match_call_ratings_score_check check (attractiveness_score >= 1.0 and attractiveness_score <= 10.0),
  constraint cm_match_call_ratings_people_check check (reviewer_id <> subject_id),
  constraint cm_match_call_ratings_call_reviewer_key unique (call_id, reviewer_id)
);

create index if not exists cm_match_call_ratings_subject_idx on public.cm_match_call_ratings (subject_id, created_at desc);
create index if not exists cm_match_call_ratings_match_idx on public.cm_match_call_ratings (match_id);
create index if not exists cm_match_call_ratings_reviewer_idx on public.cm_match_call_ratings (reviewer_id);

alter table public.cm_match_calls enable row level security;
alter table public.cm_match_call_ratings enable row level security;

drop policy if exists cm_match_calls_select_participant on public.cm_match_calls;
create policy cm_match_calls_select_participant
  on public.cm_match_calls for select to authenticated
  using (cm_private.is_match_member(match_id, (select auth.uid())));

drop policy if exists cm_match_call_ratings_select_own on public.cm_match_call_ratings;
create policy cm_match_call_ratings_select_own
  on public.cm_match_call_ratings for select to authenticated
  using ((select auth.uid()) = reviewer_id or (select auth.uid()) = subject_id);

grant select on public.cm_match_calls to authenticated;
grant select on public.cm_match_call_ratings to authenticated;

-- Restore the table writes the existing client already performs under RLS.
grant select, insert, update on public.cm_profiles to authenticated;
grant select, insert, update on public.cm_swipes to authenticated;
grant select, update on public.cm_matches to authenticated;
grant select, insert on public.cm_messages to authenticated;
grant select, insert, delete on public.cm_message_reactions to authenticated;

create or replace function cm_private.expire_stale_matches()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_count integer;
begin
  update public.cm_matches
  set status = 'expired'
  where status = 'active'
    and video_call_completed_at is null
    and video_call_deadline_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function cm_private.is_active_match_member(p_match uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.cm_matches m
    where m.id = p_match
      and m.status = 'active'
      and p_user in (m.user_a, m.user_b)
      and (m.video_call_completed_at is not null or m.video_call_deadline_at > now())
  );
$$;

create or replace function cm_private.is_matched_with(p_other uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.cm_matches m
    where p_user in (m.user_a, m.user_b)
      and p_other in (m.user_a, m.user_b)
      and p_other <> p_user
      and m.status = 'active'
      and (m.video_call_completed_at is not null or m.video_call_deadline_at > now())
  );
$$;

create or replace function cm_private.has_pending_call_rating(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1
    from public.cm_match_calls c
    join public.cm_matches m on m.id = c.match_id
    where c.connected_at is not null
      and c.ended_at is not null
      and p_user in (m.user_a, m.user_b)
      and not exists (
        select 1 from public.cm_match_call_ratings r
        where r.call_id = c.id and r.reviewer_id = p_user
      )
  );
$$;

create or replace function cm_private.recompute_post_call_score(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_avg numeric(3,1);
  v_cnt integer;
begin
  select round(avg(attractiveness_score)::numeric, 1), count(*)::integer
    into v_avg, v_cnt
  from public.cm_match_call_ratings
  where subject_id = p_user_id;

  update public.cm_profiles
  set post_call_score = case when coalesce(v_cnt, 0) = 0 then null else v_avg end,
      post_call_vote_count = coalesce(v_cnt, 0),
      updated_at = now()
  where id = p_user_id;
end;
$$;

create or replace function cm_private.on_swipe()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_a uuid := least(new.swiper_id, new.target_id);
  v_b uuid := greatest(new.swiper_id, new.target_id);
begin
  perform cm_private.expire_stale_matches();
  if cm_private.has_pending_call_rating(new.swiper_id) then
    raise exception 'finish your post-call rating before matching again';
  end if;
  if new.direction = 'like'
     and cm_private.compatible(new.swiper_id, new.target_id)
     and exists (
       select 1 from public.cm_swipes s
       where s.swiper_id = new.target_id and s.target_id = new.swiper_id and s.direction = 'like'
     ) then
    insert into public.cm_matches (user_a, user_b, mode, score_delta)
    values (v_a, v_b, new.mode, cm_private.match_delta(new.swiper_id, new.target_id))
    on conflict (user_a, user_b) do nothing;
  end if;
  return new;
end;
$$;

drop function if exists public.cm_get_discover_profiles(text, integer, integer);
create function public.cm_get_discover_profiles(p_mode text default 'swipe', p_limit integer default 50, p_max_miles integer default null)
returns table(
  id uuid, display_name text, gender text, birth_year integer, city text, region text, bio text,
  height_cm integer, weight_lbs integer, avatar_path text, scan_video_path text, extra_photo_paths text[],
  score_visibility text, latest_score numeric, percentile numeric, last_scan_at timestamptz,
  peoples_score numeric, peoples_vote_count integer, my_vote numeric, distance_miles integer,
  post_call_score numeric, post_call_vote_count integer,
  after_dark_linked boolean, after_dark_alias text, after_dark_headline text, after_dark_photo_path text,
  after_dark_score numeric, after_dark_vote_count integer, yes_count integer, no_count integer
)
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me public.cm_profiles;
  v_my_eff numeric;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if p_mode is null or p_mode not in ('auto','swipe','drops','rate') then raise exception 'invalid mode'; end if;
  perform cm_private.expire_stale_matches();
  if cm_private.has_pending_call_rating(v_uid) then
    raise exception 'finish your post-call rating before browsing';
  end if;
  select * into v_me from public.cm_profiles p where p.id = v_uid;
  if not found or not cm_private.is_admitted(v_uid) then
    raise exception 'an admitted, unexpired live video check is required';
  end if;
  v_my_eff := cm_private.effective_score(v_me.latest_score, v_me.peoples_score, v_me.peoples_vote_count);

  return query
  with swipe_agg as (
    select
      sw.target_id,
      count(distinct sw.swiper_id) filter (where sw.direction = 'like')::integer as yes_count,
      count(distinct sw.swiper_id) filter (where sw.direction = 'pass')::integer as no_count
    from public.cm_swipes sw
    group by sw.target_id
  ),
  base as (
    select p.id, p.display_name, p.gender, p.birth_year, p.city, p.region, p.bio, p.height_cm, p.weight_lbs,
           p.avatar_path, p.scan_video_path, p.extra_photo_paths, p.score_visibility,
           case when p.score_visibility = 'private' then null else p.peoples_score end as latest_score,
           case when p.score_visibility = 'private' then null else p.percentile end as percentile,
           p.last_scan_at,
           case when p.score_visibility = 'private' then null else p.peoples_score end as peoples_score,
           case when p.score_visibility = 'private' then 0 else p.peoples_vote_count end as peoples_vote_count,
           v.score as my_vote,
           cm_private.approx_distance_miles(v_me.lat, v_me.lng, p.lat, p.lng) as distance_miles,
           case when p.score_visibility = 'private' then null else p.post_call_score end as post_call_score,
           case when p.score_visibility = 'private' then 0 else p.post_call_vote_count end as post_call_vote_count,
           (p.after_dark_enabled and p.after_dark_linked) as after_dark_linked,
           case when (p.after_dark_enabled and p.after_dark_linked)
             then coalesce(nullif(trim(p.after_dark_alias), ''), 'After Dark #' || upper(substr(p.id::text, 1, 4)))
             else null end as after_dark_alias,
           case when (p.after_dark_enabled and p.after_dark_linked) then p.after_dark_headline else null end as after_dark_headline,
           case when (p.after_dark_enabled and p.after_dark_linked) then p.after_dark_photo_path else null end as after_dark_photo_path,
           case when (p.after_dark_enabled and p.after_dark_linked) then p.after_dark_score else null end as after_dark_score,
           case when (p.after_dark_enabled and p.after_dark_linked) then p.after_dark_vote_count else 0 end as after_dark_vote_count,
           case when p.score_visibility = 'private' then null else coalesce(sa.yes_count, 0) end as yes_count,
           case when p.score_visibility = 'private' then null else coalesce(sa.no_count, 0) end as no_count,
           abs(cm_private.effective_score(p.latest_score, p.peoples_score, p.peoples_vote_count) - v_my_eff) as score_delta,
           p.created_at
    from public.cm_profiles p
    left join public.cm_score_votes v on v.voter_id = v_uid and v.target_id = p.id
    left join swipe_agg sa on sa.target_id = p.id
    where p.id <> v_uid
      and p.admission_status = 'admitted' and p.scan_verified and p.scan_expires_at > now()
      and p.gender is not null and v_me.gender is not null and p.gender <> v_me.gender
      and p.score_visibility = v_me.score_visibility
      and (
        p_mode = 'rate'
        or (
          not exists (select 1 from public.cm_swipes s where s.swiper_id = v_uid and s.target_id = p.id and s.mode = 'swipe')
          and not exists (select 1 from public.cm_matches m where m.user_a = least(v_uid, p.id) and m.user_b = greatest(v_uid, p.id))
        )
      )
  )
  select b.id, b.display_name, b.gender, b.birth_year, b.city, b.region, b.bio, b.height_cm, b.weight_lbs,
         b.avatar_path, b.scan_video_path, b.extra_photo_paths, b.score_visibility, b.latest_score, b.percentile, b.last_scan_at,
         b.peoples_score, b.peoples_vote_count, b.my_vote, b.distance_miles,
         b.post_call_score, b.post_call_vote_count,
         b.after_dark_linked, b.after_dark_alias, b.after_dark_headline,
         b.after_dark_photo_path, b.after_dark_score, b.after_dark_vote_count,
         b.yes_count, b.no_count
  from base b
  where p_max_miles is null or b.distance_miles is null or b.distance_miles <= p_max_miles
  order by
    case when p_mode = 'rate' and b.my_vote is null then 0 else 1 end,
    case
      when b.distance_miles is not null and b.distance_miles <= 10 then 0
      when b.distance_miles is not null and b.distance_miles <= 25 then 1
      when b.distance_miles is not null and b.distance_miles <= 50 then 2
      when v_me.city is not null and lower(b.city) = lower(v_me.city) then 1
      else 3
    end,
    coalesce(b.distance_miles, 99999),
    b.score_delta,
    b.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

drop function if exists public.cm_get_related_profiles();
create function public.cm_get_related_profiles()
returns table(
  id uuid, display_name text, gender text, birth_year integer, city text, region text, bio text,
  height_cm integer, weight_lbs integer, avatar_path text, extra_photo_paths text[], score_visibility text,
  latest_score numeric, percentile numeric, last_scan_at timestamptz, peoples_score numeric, peoples_vote_count integer,
  my_vote numeric, distance_miles integer, post_call_score numeric, post_call_vote_count integer,
  public_feed_opt_in boolean, public_score numeric, public_vote_count integer
)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  perform cm_private.expire_stale_matches();
  return query
  with me as (
    select lat, lng from public.cm_profiles where id = (select auth.uid())
  )
  select p.id, p.display_name, p.gender, p.birth_year, p.city, p.region, p.bio, p.height_cm, p.weight_lbs,
         p.avatar_path, p.extra_photo_paths, p.score_visibility,
         case when p.score_visibility = 'private' and p.id <> (select auth.uid()) then null else p.latest_score end,
         case when p.score_visibility = 'private' and p.id <> (select auth.uid()) then null else p.percentile end,
         p.last_scan_at,
         case when p.score_visibility = 'private' and p.id <> (select auth.uid()) then null else p.peoples_score end,
         case when p.score_visibility = 'private' and p.id <> (select auth.uid()) then 0 else p.peoples_vote_count end,
         v.score as my_vote,
         cm_private.approx_distance_miles(me.lat, me.lng, p.lat, p.lng) as distance_miles,
         case when p.score_visibility = 'private' and p.id <> (select auth.uid()) then null else p.post_call_score end,
         case when p.score_visibility = 'private' and p.id <> (select auth.uid()) then 0 else p.post_call_vote_count end,
         p.public_feed_opt_in,
         case when p.public_feed_opt_in then p.public_score else null end,
         case when p.public_feed_opt_in then p.public_vote_count else 0 end
  from public.cm_profiles p
  left join me on true
  left join public.cm_score_votes v on v.voter_id = (select auth.uid()) and v.target_id = p.id
  where (select auth.uid()) is not null
    and p.id <> (select auth.uid())
    and (
      cm_private.is_matched_with(p.id, (select auth.uid()))
      or cm_private.in_my_tier_drops(p.id, (select auth.uid()))
    );
end;
$$;

create or replace function public.cm_expire_stale_matches()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  return cm_private.expire_stale_matches();
end;
$$;

create or replace function public.cm_get_pending_call_rating()
returns table(call_id uuid, match_id uuid, partner_id uuid, partner_name text)
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  perform cm_private.expire_stale_matches();
  return query
  select c.id, c.match_id,
         case when m.user_a = v_uid then m.user_b else m.user_a end,
         p.display_name
  from public.cm_match_calls c
  join public.cm_matches m on m.id = c.match_id
  join public.cm_profiles p on p.id = case when m.user_a = v_uid then m.user_b else m.user_a end
  where c.connected_at is not null
    and c.ended_at is not null
    and v_uid in (m.user_a, m.user_b)
    and not exists (
      select 1 from public.cm_match_call_ratings r
      where r.call_id = c.id and r.reviewer_id = v_uid
    )
  order by c.ended_at desc
  limit 1;
end;
$$;

create or replace function public.cm_start_match_video_call(p_match_id uuid)
returns public.cm_match_calls
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.cm_matches;
  v_call public.cm_match_calls;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  perform cm_private.expire_stale_matches();
  if cm_private.has_pending_call_rating(v_uid) then
    raise exception 'finish your post-call rating before starting another call';
  end if;
  select * into v_match from public.cm_matches where id = p_match_id;
  if not found then raise exception 'match not found'; end if;
  if v_uid <> v_match.user_a and v_uid <> v_match.user_b then
    raise exception 'not a participant in this match';
  end if;
  if v_match.status <> 'active' or (v_match.video_call_completed_at is null and v_match.video_call_deadline_at <= now()) then
    raise exception 'this match is no longer open for a video call';
  end if;

  select * into v_call
  from public.cm_match_calls
  where match_id = p_match_id and ended_at is null
  order by started_at desc
  limit 1;

  if found then
    return v_call;
  end if;

  insert into public.cm_match_calls (match_id, started_by)
  values (p_match_id, v_uid)
  returning * into v_call;
  return v_call;
end;
$$;

create or replace function public.cm_mark_match_video_connected(p_call_id uuid)
returns public.cm_match_calls
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_call public.cm_match_calls;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select * into v_call from public.cm_match_calls where id = p_call_id;
  if not found then raise exception 'call not found'; end if;
  if not cm_private.is_match_member(v_call.match_id, v_uid) then
    raise exception 'not a participant in this match';
  end if;
  if v_call.ended_at is not null then
    return v_call;
  end if;
  update public.cm_match_calls
  set connected_at = coalesce(connected_at, now())
  where id = p_call_id
  returning * into v_call;
  return v_call;
end;
$$;

create or replace function public.cm_end_match_video_call(p_call_id uuid, p_connected boolean default false)
returns public.cm_match_calls
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_call public.cm_match_calls;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select * into v_call from public.cm_match_calls where id = p_call_id;
  if not found then raise exception 'call not found'; end if;
  if not cm_private.is_match_member(v_call.match_id, v_uid) then
    raise exception 'not a participant in this match';
  end if;

  update public.cm_match_calls
  set connected_at = case when p_connected then coalesce(connected_at, now()) else connected_at end,
      ended_at = coalesce(ended_at, now()),
      ended_by = coalesce(ended_by, v_uid)
  where id = p_call_id
  returning * into v_call;

  if v_call.connected_at is not null then
    update public.cm_matches
    set video_call_completed_at = coalesce(video_call_completed_at, now())
    where id = v_call.match_id
      and status = 'active';
  end if;

  return v_call;
end;
$$;

create or replace function public.cm_submit_match_call_rating(
  p_call_id uuid,
  p_attractiveness_score numeric,
  p_profile_matched boolean
)
returns public.cm_match_call_ratings
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_call public.cm_match_calls;
  v_match public.cm_matches;
  v_subject uuid;
  v_score numeric(3,1);
  v_row public.cm_match_call_ratings;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if p_attractiveness_score is null or p_attractiveness_score < 1.0 or p_attractiveness_score > 10.0 then
    raise exception 'attractiveness must be between 1.0 and 10.0';
  end if;
  if p_profile_matched is null then
    raise exception 'say whether they matched their profile on the live video call';
  end if;

  v_score := round(p_attractiveness_score::numeric, 1);

  select * into v_call from public.cm_match_calls where id = p_call_id;
  if not found then raise exception 'call not found'; end if;
  if v_call.connected_at is null or v_call.ended_at is null then
    raise exception 'rate the call after it ends';
  end if;

  select * into v_match from public.cm_matches where id = v_call.match_id;
  if v_uid <> v_match.user_a and v_uid <> v_match.user_b then
    raise exception 'not a participant in this match';
  end if;
  v_subject := case when v_match.user_a = v_uid then v_match.user_b else v_match.user_a end;

  insert into public.cm_match_call_ratings (
    call_id, match_id, reviewer_id, subject_id, attractiveness_score, profile_matched
  ) values (
    p_call_id, v_match.id, v_uid, v_subject, v_score, p_profile_matched
  )
  returning * into v_row;

  perform cm_private.recompute_post_call_score(v_subject);
  return v_row;
exception
  when unique_violation then
    raise exception 'you already rated this video call';
end;
$$;

create or replace function public.cm_unmatch(p_match_id uuid)
returns public.cm_matches
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.cm_matches;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if cm_private.has_pending_call_rating(v_uid) then
    raise exception 'finish your post-call rating before unmatching';
  end if;
  update public.cm_matches
  set status = 'unmatched'
  where id = p_match_id
    and v_uid in (user_a, user_b)
    and status = 'active'
  returning * into v_match;
  if not found then raise exception 'match not found'; end if;
  return v_match;
end;
$$;

create or replace function public.cm_auto_match(p_limit integer default 5, p_max_km double precision default 80, p_max_delta numeric default 1.0)
returns setof cm_matches
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me public.cm_profiles;
  v_my_eff numeric;
  v_band numeric;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  perform cm_private.expire_stale_matches();
  if cm_private.has_pending_call_rating(v_uid) then
    raise exception 'finish your post-call rating before matching again';
  end if;
  select * into v_me from public.cm_profiles where id = v_uid;
  if not cm_private.is_admitted(v_uid) then raise exception 'an admitted, unexpired live scan is required'; end if;
  if v_me.gender is null then raise exception 'set your gender first'; end if;
  p_limit := least(greatest(coalesce(p_limit, 5), 1), 20);
  v_band := least(greatest(coalesce(p_max_delta, 1.0), 0.2), 2.5);
  v_my_eff := cm_private.effective_score(v_me.latest_score, v_me.peoples_score, v_me.peoples_vote_count);

  return query
  with cands as (
    select p.id,
      abs(cm_private.effective_score(p.latest_score, p.peoples_score, p.peoples_vote_count) - v_my_eff) as delta
    from public.cm_profiles p
    where p.id <> v_uid
      and p.admission_status = 'admitted' and p.scan_verified and p.scan_expires_at > now()
      and p.gender is not null and p.gender <> v_me.gender
      and p.score_visibility = v_me.score_visibility
      and abs(cm_private.effective_score(p.latest_score, p.peoples_score, p.peoples_vote_count) - v_my_eff) <= v_band
      and (
        (v_me.lat is not null and v_me.lng is not null and p.lat is not null and p.lng is not null
          and 6371 * 2 * asin(sqrt(
              power(sin(radians(p.lat - v_me.lat) / 2), 2)
              + cos(radians(v_me.lat)) * cos(radians(p.lat)) * power(sin(radians(p.lng - v_me.lng) / 2), 2)
            )) <= p_max_km)
        or (v_me.city is not null and lower(p.city) = lower(v_me.city))
        or (v_me.lat is null and v_me.city is null)
      )
      and not exists (
        select 1 from public.cm_matches m
        where m.user_a = least(v_uid, p.id) and m.user_b = greatest(v_uid, p.id)
      )
      and not exists (
        select 1 from public.cm_swipes s
        where s.swiper_id in (v_uid, p.id) and s.target_id in (v_uid, p.id) and s.direction = 'pass'
      )
    order by delta asc, random()
    limit p_limit
  ), ins as (
    insert into public.cm_matches (user_a, user_b, mode, score_delta)
    select least(v_uid, c.id), greatest(v_uid, c.id), 'auto',
           case when v_me.score_visibility = 'private' then null else round(c.delta, 1) end
      from cands c
    on conflict (user_a, user_b) do nothing
    returning *
  )
  select * from ins;
end;
$$;

create or replace function public.cm_random_match()
returns setof cm_matches
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me public.cm_profiles;
  v_my_eff numeric;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  perform cm_private.expire_stale_matches();
  if cm_private.has_pending_call_rating(v_uid) then
    raise exception 'finish your post-call rating before matching again';
  end if;
  select * into v_me from public.cm_profiles where id = v_uid;
  if not cm_private.is_admitted(v_uid) then raise exception 'an admitted, unexpired live scan is required'; end if;
  if v_me.gender is null then raise exception 'set your gender first'; end if;
  v_my_eff := cm_private.effective_score(v_me.latest_score, v_me.peoples_score, v_me.peoples_vote_count);

  return query
  with pick as (
    select p.id,
      abs(cm_private.effective_score(p.latest_score, p.peoples_score, p.peoples_vote_count) - v_my_eff) as delta
    from public.cm_profiles p
    where p.id <> v_uid
      and p.admission_status = 'admitted' and p.scan_verified and p.scan_expires_at > now()
      and p.gender is not null and p.gender <> v_me.gender
      and p.score_visibility = v_me.score_visibility
      and not exists (
        select 1 from public.cm_matches m
        where m.user_a = least(v_uid, p.id) and m.user_b = greatest(v_uid, p.id)
      )
    order by random()
    limit 1
  ), ins as (
    insert into public.cm_matches (user_a, user_b, mode, score_delta)
    select least(v_uid, c.id), greatest(v_uid, c.id), 'auto',
           case when v_me.score_visibility = 'private' then null else round(c.delta, 1) end
      from pick c
    on conflict (user_a, user_b) do nothing
    returning *
  )
  select * from ins;
end;
$$;

create or replace function public.cm_globe_request_match(p_room_id text, p_partner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_mutual boolean := false;
  v_a uuid;
  v_b uuid;
  v_match_id uuid;
  v_partner jsonb;
begin
  if v_me is null then
    raise exception 'sign in required to reveal or match';
  end if;
  if p_partner_id is null or p_partner_id = v_me then
    raise exception 'invalid partner';
  end if;
  perform cm_private.expire_stale_matches();
  if cm_private.has_pending_call_rating(v_me) then
    raise exception 'finish your post-call rating before matching again';
  end if;

  insert into public.cm_globe_reveals (room_id, user_id, partner_id)
  values (p_room_id, v_me, p_partner_id)
  on conflict (room_id, user_id) do update set partner_id = excluded.partner_id, created_at = now();

  select exists (
    select 1 from public.cm_globe_reveals
    where room_id = p_room_id and user_id = p_partner_id and partner_id = v_me
  ) into v_mutual;

  if v_mutual then
    v_a := least(v_me, p_partner_id);
    v_b := greatest(v_me, p_partner_id);

    insert into public.cm_matches (user_a, user_b, mode, status)
    values (v_a, v_b, 'globe', 'active')
    on conflict (user_a, user_b) do update
      set status = 'active',
          video_call_deadline_at = case
            when public.cm_matches.status = 'active'
             and (public.cm_matches.video_call_completed_at is not null or public.cm_matches.video_call_deadline_at > now())
            then public.cm_matches.video_call_deadline_at
            else now() + interval '24 hours'
          end,
          video_call_completed_at = case
            when public.cm_matches.status = 'active'
             and (public.cm_matches.video_call_completed_at is not null or public.cm_matches.video_call_deadline_at > now())
            then public.cm_matches.video_call_completed_at
            else null
          end
    returning id into v_match_id;

    select public.cm_globe_face_card(p_partner_id) into v_partner;
  end if;

  return jsonb_build_object(
    'mutual', v_mutual,
    'match_id', v_match_id,
    'partner', v_partner
  );
end;
$$;

create or replace function public.cm_globe_face_card(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'display_name', p.display_name,
    'gender', p.gender,
    'birth_year', p.birth_year,
    'city', p.city,
    'region', p.region,
    'avatar_path', p.avatar_path,
    'scan_verified', p.scan_verified,
    'score_visibility', p.score_visibility,
    'peoples_score', case when p.score_visibility = 'public' then p.peoples_score else null end,
    'peoples_vote_count', case when p.score_visibility = 'public' then p.peoples_vote_count else 0 end,
    'post_call_score', case when p.score_visibility = 'public' then p.post_call_score else null end,
    'post_call_vote_count', case when p.score_visibility = 'public' then p.post_call_vote_count else 0 end,
    'public_feed_opt_in', p.public_feed_opt_in,
    'public_score', case when p.public_feed_opt_in then p.public_score else null end,
    'public_vote_count', case when p.public_feed_opt_in then p.public_vote_count else 0 end
  )
  from public.cm_profiles p
  where p.id = p_user_id;
$$;

drop function if exists public.cm_public_feed_profiles(text, integer);
create function public.cm_public_feed_profiles(p_device_hash text default null, p_limit integer default 40)
returns table(
  id uuid, display_name text, gender text, birth_year integer, city text, region text, bio text,
  avatar_path text, scan_video_path text, public_score numeric, public_vote_count integer,
  already_voted boolean, my_score numeric, score_visibility text,
  peoples_score numeric, peoples_vote_count integer, post_call_score numeric, post_call_vote_count integer
)
language sql
security definer
set search_path to 'public'
as $$
  select
    p.id,
    p.display_name,
    p.gender,
    p.birth_year,
    p.city,
    p.region,
    p.bio,
    p.avatar_path,
    p.scan_video_path,
    p.public_score,
    p.public_vote_count,
    (r.id is not null) as already_voted,
    r.score as my_score,
    p.score_visibility,
    case when p.score_visibility = 'private' then null else p.peoples_score end,
    case when p.score_visibility = 'private' then 0 else p.peoples_vote_count end,
    case when p.score_visibility = 'private' then null else p.post_call_score end,
    case when p.score_visibility = 'private' then 0 else p.post_call_vote_count end
  from public.cm_profiles p
  left join public.cm_public_ratings r
    on r.target_id = p.id
   and p_device_hash is not null
   and r.device_hash = trim(p_device_hash)
  where p.public_feed_opt_in = true
    and (p.scan_video_path is not null or p.avatar_path is not null)
  order by (r.id is not null) asc, p.public_vote_count asc, p.updated_at desc
  limit greatest(1, least(coalesce(p_limit, 40), 100));
$$;

drop function if exists public.cm_get_after_dark_matches();
create function public.cm_get_after_dark_matches()
returns table(
  match_id uuid, partner_id uuid, created_at timestamptz, alias text, gender text, birth_year integer,
  city text, region text, after_dark_headline text, after_dark_photo_path text, after_dark_score numeric,
  after_dark_vote_count integer, distance_miles integer, my_revealed boolean, their_revealed boolean,
  both_revealed boolean, revealed_display_name text, revealed_avatar_path text, revealed_bio text,
  revealed_height_cm integer, revealed_weight_lbs integer, revealed_latest_score numeric, revealed_peoples_score numeric,
  revealed_peoples_vote_count integer, revealed_post_call_score numeric, revealed_post_call_vote_count integer,
  revealed_public_feed_opt_in boolean, revealed_public_score numeric, revealed_public_vote_count integer
)
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me public.cm_profiles;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select * into v_me from public.cm_profiles p where p.id = v_uid;
  if not found then raise exception 'profile not found'; end if;

  return query
  select
    m.id as match_id,
    p.id as partner_id,
    m.created_at,
    coalesce(nullif(trim(p.after_dark_alias), ''), 'After Dark #' || upper(substr(p.id::text, 1, 4))) as alias,
    p.gender,
    p.birth_year,
    p.city,
    p.region,
    p.after_dark_headline,
    p.after_dark_photo_path,
    p.after_dark_score,
    p.after_dark_vote_count,
    cm_private.approx_distance_miles(v_me.lat, v_me.lng, p.lat, p.lng) as distance_miles,
    case when v_uid = m.user_a then m.user_a_revealed else m.user_b_revealed end as my_revealed,
    case when v_uid = m.user_a then m.user_b_revealed else m.user_a_revealed end as their_revealed,
    (m.user_a_revealed and m.user_b_revealed) as both_revealed,
    case when (m.user_a_revealed and m.user_b_revealed) then p.display_name else null end as revealed_display_name,
    case when (m.user_a_revealed and m.user_b_revealed) then p.avatar_path else null end as revealed_avatar_path,
    case when (m.user_a_revealed and m.user_b_revealed) then p.bio else null end as revealed_bio,
    case when (m.user_a_revealed and m.user_b_revealed) then p.height_cm else null end as revealed_height_cm,
    case when (m.user_a_revealed and m.user_b_revealed) then p.weight_lbs else null end as revealed_weight_lbs,
    case when (m.user_a_revealed and m.user_b_revealed) and p.score_visibility <> 'private' then p.latest_score else null end as revealed_latest_score,
    case when (m.user_a_revealed and m.user_b_revealed) and p.score_visibility <> 'private' then p.peoples_score else null end as revealed_peoples_score,
    case when (m.user_a_revealed and m.user_b_revealed) and p.score_visibility <> 'private' then p.peoples_vote_count else 0 end as revealed_peoples_vote_count,
    case when (m.user_a_revealed and m.user_b_revealed) and p.score_visibility <> 'private' then p.post_call_score else null end as revealed_post_call_score,
    case when (m.user_a_revealed and m.user_b_revealed) and p.score_visibility <> 'private' then p.post_call_vote_count else 0 end as revealed_post_call_vote_count,
    case when (m.user_a_revealed and m.user_b_revealed) then p.public_feed_opt_in else false end as revealed_public_feed_opt_in,
    case when (m.user_a_revealed and m.user_b_revealed) and p.public_feed_opt_in then p.public_score else null end as revealed_public_score,
    case when (m.user_a_revealed and m.user_b_revealed) and p.public_feed_opt_in then p.public_vote_count else 0 end as revealed_public_vote_count
  from public.cm_after_dark_matches m
  join public.cm_profiles p on p.id = case when v_uid = m.user_a then m.user_b else m.user_a end
  where v_uid in (m.user_a, m.user_b)
  order by m.created_at desc;
end;
$$;

drop function if exists public.cm_submit_reality_audit(uuid, text, text);
drop table if exists public.cm_reality_audits;

revoke all on function public.cm_get_discover_profiles(text, integer, integer) from public, anon;
revoke all on function public.cm_get_related_profiles() from public, anon;
revoke all on function public.cm_expire_stale_matches() from public, anon;
revoke all on function public.cm_get_pending_call_rating() from public, anon;
revoke all on function public.cm_start_match_video_call(uuid) from public, anon;
revoke all on function public.cm_mark_match_video_connected(uuid) from public, anon;
revoke all on function public.cm_end_match_video_call(uuid, boolean) from public, anon;
revoke all on function public.cm_submit_match_call_rating(uuid, numeric, boolean) from public, anon;
revoke all on function public.cm_unmatch(uuid) from public, anon;
revoke all on function public.cm_auto_match(integer, double precision, numeric) from public, anon;
revoke all on function public.cm_random_match() from public, anon;
revoke all on function public.cm_globe_request_match(text, uuid) from public, anon;
revoke all on function public.cm_globe_face_card(uuid) from public, anon;
revoke all on function public.cm_public_feed_profiles(text, integer) from public;
revoke all on function public.cm_get_after_dark_matches() from public, anon;

grant execute on function public.cm_get_discover_profiles(text, integer, integer) to authenticated, service_role;
grant execute on function public.cm_get_related_profiles() to authenticated, service_role;
grant execute on function public.cm_expire_stale_matches() to authenticated, service_role;
grant execute on function public.cm_get_pending_call_rating() to authenticated, service_role;
grant execute on function public.cm_start_match_video_call(uuid) to authenticated, service_role;
grant execute on function public.cm_mark_match_video_connected(uuid) to authenticated, service_role;
grant execute on function public.cm_end_match_video_call(uuid, boolean) to authenticated, service_role;
grant execute on function public.cm_submit_match_call_rating(uuid, numeric, boolean) to authenticated, service_role;
grant execute on function public.cm_unmatch(uuid) to authenticated, service_role;
grant execute on function public.cm_auto_match(integer, double precision, numeric) to authenticated, service_role;
grant execute on function public.cm_random_match() to authenticated, service_role;
grant execute on function public.cm_globe_request_match(text, uuid) to authenticated, service_role;
grant execute on function public.cm_globe_face_card(uuid) to authenticated, service_role;
grant execute on function public.cm_public_feed_profiles(text, integer) to authenticated, anon, service_role;
grant execute on function public.cm_get_after_dark_matches() to authenticated, service_role;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cm_match_calls'
  ) then
    alter publication supabase_realtime add table public.cm_match_calls;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cm_match_call_ratings'
  ) then
    alter publication supabase_realtime add table public.cm_match_call_ratings;
  end if;
end $$;

update public.cm_site_copy
set value = 'Rating Match is looksmatched dating. A People''s Rating out of 10, a 20-second live video check that locks for 30 days, and looksmatch within ±1.0. Heterosexual matching only: men meet women. After a match, you have 24 hours to complete a video call. Hang up, then rate attractiveness out of 10 and whether they matched their profile. Profiles show Members, Public, and Post-call ratings with how many ratings each score includes. Public or Private pools, approximate distance, and an opt-in non-explicit After Dark pool.'
where key = 'meta.description';
