# Teetop Orb Academy — Student Reviews Setup

The website files provide the public reviews page, homepage and site-wide review prompts, and a private review-management screen. The production data service is Supabase; Cloudflare Turnstile protects the public submission endpoint.

## What is already in the repository

- `reviews.html`: public review list and student submission form.
- `review-admin.html`: private administrator dashboard.
- `reviews-config.js`: public browser configuration placeholders. Only the Supabase anon/publishable key and Turnstile site key belong here.
- `reviews.js` and `review-admin.js`: browser logic.
- `supabase/migrations/20261210_student_reviews.sql`: database tables, row-level security, summary function and rate-limit function.
- `supabase/functions/submit-review/index.ts`: server-side submission endpoint. It verifies Turnstile before inserting a published review.
- `supabase/config.toml`: Edge Function deployment settings.

## 1. Create the Supabase project

1. The Supabase project has been created at `https://yxjgxurmuwagzjwmthxn.supabase.co`.
2. The project URL and the `sb_publishable_` key you supplied have already been added to `reviews-config.js` and committed to the website repository.
3. No private database password, service-role key or secret key has been added to the website.
4. The remaining database and server setup must be completed in this Supabase project.

The publishable key is intended for the browser because Row Level Security restricts the records it can access. Never put a service-role/secret key or the Turnstile secret in website files, HTML, or GitHub.

## 2. Create the Cloudflare Turnstile widget

1. Open https://dash.cloudflare.com/ and choose Turnstile.
2. Create a widget named `Teetop Orb Academy Student Reviews`.
3. Choose Managed mode and allow only `teetoporb.com` and `www.teetoporb.com`.
4. Copy the **site key** into `turnstileSiteKey` in `reviews-config.js`. This is the only remaining public website setting.
5. Keep the **secret key** private. It belongs in the Supabase Edge Function secrets, never in GitHub or browser code.

## 3. Database migration (already applied)

The migrations `student_reviews_setup`, `harden_review_policies`, and `review_rate_limit_policy_and_index` have been applied to the Supabase project. Public visitors can read published reviews, but cannot directly insert, update, or delete reviews. Only authorised administrators can moderate existing records.

## 4. Edge Function (already deployed)

The `submit-review` Edge Function is active in Supabase. After creating the Cloudflare Turnstile widget, open Supabase Dashboard → Edge Functions → Secrets and add:

- `TURNSTILE_SECRET_KEY`: the private Turnstile secret key.
- `REVIEW_RATE_LIMIT_SALT`: optional, a new long random value used to hash rate-limit identifiers. The function uses the private Supabase API key as a fallback if this value is not set.

Supabase supplies its project URL and server-side secret key to the deployed function. Do not put either in the public website configuration.

## 5. Create the review administrator

1. In Supabase Dashboard → Authentication → Users, create an administrator user. Keep public sign-ups disabled.
2. Copy that user's UUID.
3. In SQL Editor, run this statement after replacing the UUID:

```sql
insert into public.review_admins (user_id)
values ('PASTE-ADMIN-USER-UUID-HERE');
```

4. Sign in at https://teetoporb.com/review-admin.html.

The administrator account must exist in Supabase Auth **and** in `public.review_admins`. Having an Auth account alone does not grant review-management rights.

## 6. Test before announcing

- Submit one test review from the live site. It should appear in the public list after a successful submission.
- Check that an unpublished/hidden review does not appear publicly.
- Sign into the administrator dashboard, hide the test review, and confirm that it disappears from the public page.
- Publish it again or delete it.
- Test a rejected or expired Turnstile token.
- Confirm that the dashboard rejects a normal non-admin Auth user.

## Important operating notes

- Student reviews are automatically published after server-side validation; the dashboard can hide or delete abusive submissions.
- The form asks for a display name, programme, rating, review and publication consent. It does not ask for a phone number or email address.
- Do not invent or pre-fill example testimonials. The site starts with an honest empty state until real learners submit reviews.
- The public review page, homepage section and site-wide prompts are connected to the database. The submission button remains disabled until the public Turnstile site key is added to `reviews-config.js` and the private Turnstile secret is stored in Supabase Edge Function Secrets.
