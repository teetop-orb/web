-- Teetop Orb Academy student reviews
-- Public users can read published reviews only.
-- Submissions are inserted by the Turnstile-verified Edge Function.
-- Internal rate-limit records live in a non-exposed private schema.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists public.student_reviews (
  id uuid primary key default gen_random_uuid(),
  student_name text not null check (char_length(btrim(student_name)) between 2 and 70),
  programme text not null check (char_length(btrim(programme)) between 3 and 120),
  rating smallint not null check (rating between 1 and 5),
  review_text text not null check (char_length(btrim(review_text)) between 20 and 1200),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists student_reviews_public_created_idx
  on public.student_reviews (created_at desc)
  where status = 'published';
create index if not exists student_reviews_programme_idx
  on public.student_reviews (programme);

create table if not exists public.review_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists private.review_rate_limits (
  fingerprint text primary key,
  window_started_at timestamptz not null default now(),
  submission_count integer not null default 0
);

alter table public.student_reviews enable row level security;
alter table public.review_admins enable row level security;
alter table private.review_rate_limits enable row level security;

revoke all on table public.student_reviews from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.student_reviews to anon, authenticated;
grant update (student_name, programme, rating, review_text, status) on table public.student_reviews to authenticated;
grant delete on table public.student_reviews to authenticated;
grant all on table public.student_reviews to service_role;

revoke all on table public.review_admins from anon, authenticated;
grant select on table public.review_admins to authenticated;
grant all on table public.review_admins to service_role;

revoke all on table private.review_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table private.review_rate_limits to service_role;

drop policy if exists "Published reviews are publicly readable" on public.student_reviews;
create policy "Published reviews are publicly readable"
  on public.student_reviews
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Review administrators can read all reviews" on public.student_reviews;
create policy "Review administrators can read all reviews"
  on public.student_reviews
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.review_admins ra
      where ra.user_id = (select auth.uid())
    )
  );

drop policy if exists "Review administrators can update reviews" on public.student_reviews;
create policy "Review administrators can update reviews"
  on public.student_reviews
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.review_admins ra
      where ra.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.review_admins ra
      where ra.user_id = (select auth.uid())
    )
  );

drop policy if exists "Review administrators can delete reviews" on public.student_reviews;
create policy "Review administrators can delete reviews"
  on public.student_reviews
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.review_admins ra
      where ra.user_id = (select auth.uid())
    )
  );

drop policy if exists "Administrators can read their own access row" on public.review_admins;
create policy "Administrators can read their own access row"
  on public.review_admins
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Invoker function: anon can see only rows permitted by the published-review
-- SELECT policy, so these aggregate values reveal only public review data.
create or replace function public.get_public_review_stats()
returns table (total_reviews bigint, average_rating numeric)
language sql
stable
set search_path = ''
as $$
  select
    count(*)::bigint,
    coalesce(round(avg(rating)::numeric, 1), 0::numeric)
  from public.student_reviews
  where status = 'published';
$$;

revoke all on function public.get_public_review_stats() from public, anon, authenticated;
grant execute on function public.get_public_review_stats() to anon, authenticated;

-- Invoker function called only by the Edge Function with a server secret key.
-- It updates a private table that is not exposed through the Data API.
create or replace function public.consume_review_rate_limit(
  p_fingerprint text,
  p_max_per_hour integer default 3
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_count integer;
begin
  if p_fingerprint is null or char_length(p_fingerprint) < 20 or char_length(p_fingerprint) > 128 then
    return false;
  end if;

  insert into private.review_rate_limits (fingerprint, window_started_at, submission_count)
  values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do update
    set submission_count = case
          when private.review_rate_limits.window_started_at < now() - interval '1 hour' then 1
          else private.review_rate_limits.submission_count + 1
        end,
        window_started_at = case
          when private.review_rate_limits.window_started_at < now() - interval '1 hour' then now()
          else private.review_rate_limits.window_started_at
        end
  returning submission_count into current_count;

  delete from private.review_rate_limits
  where window_started_at < now() - interval '1 day';

  return current_count <= greatest(1, least(coalesce(p_max_per_hour, 3), 10));
end;
$$;

revoke all on function public.consume_review_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.consume_review_rate_limit(text, integer) to service_role;
