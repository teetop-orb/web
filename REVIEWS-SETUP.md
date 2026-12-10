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

The anon/publishable key is intended for the browser when Row Level Security is correctly configured. Never put a service-role/secret key in website files, HTML, or GitHub.

## 2. Create the Cloudflare Turnstile widget

1. Open https://dash.cloudflare.com/ and choose Turnstile.
2. Create a widget named `Teetop Orb Academy Student Reviews`.
3. Choose Managed mode and allow only `teetoporb.com` and `www.teetoporb.com`.
4. Copy the **site key** into `turnstileSiteKey` in `reviews-config.js`. This is the only remaining public website setting.
5. Keep the **secret key** private. It belongs in the Supabase Edge Function secrets, never in GitHub or browser code.

## 3. Apply the database migration

Open Supabase Dashboard → SQL Editor. Paste and run the complete contents of:

`supabase/migrations/20261210_student_reviews.sql`

The migration enables row-level security. Public visitors can read published reviews, but cannot directly insert, update, or delete reviews. Only authorised administrators can moderate existing records.

## 4. Deploy the submission function

Install the Supabase CLI, then from the repository root:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy submit-review
```

In Supabase Dashboard → Edge Functions → Secrets, add:

- `TURNSTILE_SECRET_KEY`: the private Turnstile secret key.
- `REVIEW_RATE_LIMIT_SALT`: a new, long random value used to hash rate-limit identifiers.

Supabase provides `SUPABASE_URL` and its secret/service key to the deployed function. Do not place those in the public configuration.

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
- The public review page and shared site-wide prompts can be deployed before Supabase is connected, but the submission button stays disabled until the three public configuration values are filled and the backend is deployed.
