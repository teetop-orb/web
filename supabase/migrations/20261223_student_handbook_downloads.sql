-- Student handbook email requests and delivery status.
-- The email list is visible only to existing review administrators.
-- Public visitors can never read the collected email addresses.

create table if not exists public.handbook_downloads (
  id uuid primary key default gen_random_uuid(),
  email text not null
    check (
      email = lower(btrim(email))
      and char_length(email) between 6 and 254
      and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    ),
  requested_at timestamptz not null default now(),
  email_status text not null default 'pending'
    check (email_status in ('pending', 'sent', 'failed')),
  email_sent_at timestamptz,
  provider_message_id text,
  failure_code text
);

create index if not exists handbook_downloads_requested_idx
  on public.handbook_downloads (requested_at desc);
create index if not exists handbook_downloads_email_requested_idx
  on public.handbook_downloads (email, requested_at desc);

create table if not exists private.handbook_request_rate_limits (
  fingerprint text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0
);

alter table public.handbook_downloads enable row level security;
alter table private.handbook_request_rate_limits enable row level security;

revoke all on table public.handbook_downloads from public, anon, authenticated;
grant select on table public.handbook_downloads to authenticated;
grant all on table public.handbook_downloads to service_role;

revoke all on table private.handbook_request_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table private.handbook_request_rate_limits to service_role;

drop policy if exists "Review administrators can view handbook requests" on public.handbook_downloads;
create policy "Review administrators can view handbook requests"
  on public.handbook_downloads
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.review_admins ra
      where ra.user_id = (select auth.uid())
    )
  );

create or replace function public.consume_handbook_request_rate_limit(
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

  insert into private.handbook_request_rate_limits (fingerprint, window_started_at, request_count)
  values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do update
    set request_count = case
          when private.handbook_request_rate_limits.window_started_at < now() - interval '1 hour' then 1
          else private.handbook_request_rate_limits.request_count + 1
        end,
        window_started_at = case
          when private.handbook_request_rate_limits.window_started_at < now() - interval '1 hour' then now()
          else private.handbook_request_rate_limits.window_started_at
        end
  returning request_count into current_count;

  delete from private.handbook_request_rate_limits
  where window_started_at < now() - interval '1 day';

  return current_count <= greatest(1, least(coalesce(p_max_per_hour, 3), 10));
end;
$$;

revoke all on function public.consume_handbook_request_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.consume_handbook_request_rate_limit(text, integer) to service_role;
