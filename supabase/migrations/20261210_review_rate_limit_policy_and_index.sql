drop index if exists public.student_reviews_programme_idx;

drop policy if exists "Service role manages review rate limits" on private.review_rate_limits;
create policy "Service role manages review rate limits"
  on private.review_rate_limits
  for all
  to service_role
  using (true)
  with check (true);
