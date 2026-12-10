-- Teetop Orb Academy student reviews
-- Apply once in Supabase Dashboard -> SQL Editor.
-- Public users may READ published reviews. New reviews are inserted only by
-- the submit-review Edge Function after Turnstile verification.

create table if not exists public.student_reviews (
  id uuid primary key default gen_random_uuid(),
  student_name text not null check (char_length(btrim(student_name)) between 2 and 70),
  programme text not null check (char_length(btrim(programme)) between 3 and 120),
  rating smallint not null check (rating between 1 and 5),
  review_text text not null check (char_length(btrim(review_text)) between 20 and 1200),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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

create table if not exists public.review_rate_limits (
  fingerprint text primary key,
  window_started_at timestamptz not null default now(),
  submission_count integer not null default 0
);

alter table public.student_reviews enable row level security;
alter table public.review_admins enable row level security;
alter table public.review_rate_limits enable row level security;

create or replace function public.is_review_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.review_admins
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_review_admin() from public, anon;
grant execute on function public.is_review_admin() to authenticated;

drop policy if exists "Published reviews are publicly readable" on public.student_reviews;
create policy "Published reviews are publicly readable"
  on public.student_reviews for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Administrators can read all reviews" on public.student_reviews;
create policy "Administrators can read all reviews"
  on public.student_reviews for select
  to authenticated
  using (public.is_review_admin());

drop policy if exists "Administrators can update reviews" on public.student_reviews;
create policy "Administrators can update reviews"
  on public.student_reviews for update
  to authenticated
  using (public.is_review_admin())
  with check (public.is_review_admin());

drop policy if exists "Administrators can delete reviews" on public.student_reviews;
create policy "Administrators can delete reviews"
  on public.student_reviews for delete
  to authenticated
  using (public.is_review_admin());

drop policy if exists "Administrators can read own membership" on public.review_admins;
create policy "Administrators can read own membership"
  on public.review_admins for select
  to authenticated
  using (user_id = auth.uid());

revoke all on public.student_reviews from anon, authenticated;
grant select on public.student_reviews to anon, authenticated;
grant update (student_name, programme, rating, review_text, status) on public.student_reviews to authenticated;
grant delete on public.student_reviews to authenticated;
revoke insert on public.student_reviews from anon, authenticated;

revoke all on public.review_admins from anon, authenticated;
grant select on public.review_admins to authenticated;
revoke all on public.review_rate_limits from anon, authenticated, public;

create or replace function public.get_public_review_stats()
returns table (total_reviews bigint, average_rating numeric)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*)::bigint,
    coalesce(round(avg(rating)::numeric, 1), 0::numeric)
  from public.student_reviews
  where status = 'published';
$$;
revoke all on function public.get_public_review_stats() from public;
grant execute on function public.get_public_review_stats() to anon, authenticated;

create or replace function public.consume_review_rate_limit(
  p_fingerprint text,
  p_max_per_hour integer default 3
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count integer;
begin
  if p_fingerprint is null or char_length(p_fingerprint) < 20 or char_length(p_fingerprint) > 128 then
    return false;
  end if;

  insert into public.review_rate_limits (fingerprint, window_started_at, submission_count)
  values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do update
    set submission_count = case
          when public.review_rate_limits.window_started_at < now() - interval '1 hour' then 1
          else public.review_rate_limits.submission_count + 1
        end,
        window_started_at = case
          when public.review_rate_limits.window_started_at < now() - interval '1 hour' then now()
          else public.review_rate_limits.window_started_at
        end
  returning submission_count into current_count;

  delete from public.review_rate_limits
  where window_started_at < now() - interval '1 day';

  return current_count <= greatest(1, least(coalesce(p_max_per_hour, 3), 10));
end;
$$;

revoke all on function public.consume_review_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.consume_review_rate_limit(text, integer) to service_role;

-- Admin membership is intentionally not self-service. After creating an
-- Auth user in the Supabase Dashboard, add that user's UUID:
-- insert into public.review_admins (user_id) values ('AUTH-USER-UUID');
