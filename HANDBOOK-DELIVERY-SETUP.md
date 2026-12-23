# Student Handbook Email Delivery

The public Student Handbook page is `student-handbook.html`. It collects an email address, verifies the request with Cloudflare Turnstile, sends the official PDF as an email attachment through Resend, and records the request in Supabase.

## Already configured

- Supabase table: `public.handbook_downloads`
- Row Level Security: enabled; only accounts in `public.review_admins` can read request records.
- Edge Functions: `import-handbook` (admin-only private-file import) and `send-handbook` (email delivery).
- Public page: `https://teetoporb.com/student-handbook.html`
- The functions reuse the existing `TURNSTILE_SECRET_KEY` secret.
- The email function attaches the PDF from a private Supabase Storage bucket; it does not send a public PDF URL.

## Secure the handbook file once

Before removing the existing public PDF from the website:

1. Wait for the new website build to finish.
2. Open `https://teetoporb.com/review-admin.html` and sign in with one of the authorised review administrator accounts.
3. In **Handbook email requests**, find the **Protect the handbook PDF** panel.
4. Select **Secure handbook PDF** and wait for the success message. This admin-only action copies the existing PDF into the private Supabase Storage bucket `private-handbook-documents`.
5. After the private copy is confirmed, remove `assets/Teetop Orb Academy - Student_Handbook.pdf` from the public website repository. The email function already reads the private Storage copy.

The private bucket is not public. The email function reads the PDF server-side and attaches it to the email.

## Required one-time email setup

Email delivery needs a transactional sender. Resend is used by the deployed function.

1. Add `mail.teetoporb.com` as a sending domain in Resend. Using a dedicated subdomain keeps handbook-delivery mail separate from the root domain's normal email reputation.
2. Add the sending DNS records Resend gives you for `mail.teetoporb.com` at the provider managing `teetoporb.com` DNS. Do not enable Receiving, replace the root domain's existing MX records, or remove any records used by your current mailbox. Only add the sending records shown for the `mail` subdomain.
3. After Resend verifies the domain, create an API key with **Sending access** and restrict it to `teetoporb.com` if that option is available.
4. Open Supabase → Edge Functions → Secrets for project `yxjgxurmuwagzjwmthxn`.
5. Add these secrets:
   - `RESEND_API_KEY` = the private Resend sending key
   - `HANDBOOK_FROM_EMAIL` = `Teetop Orb Academy <handbook@mail.teetoporb.com>`
   - `HANDBOOK_RATE_LIMIT_SALT` = optional long random private value. If omitted, the function uses the Supabase server key as its rate-limit salt.
6. Save the secrets. Supabase makes new Edge Function secrets available without redeploying.

Do not place the Resend API key or any Supabase secret key in website files, GitHub, browser code, or chat messages.

## Verify the flow

1. Open `https://teetoporb.com/student-handbook.html`.
2. Enter an email address you can access and complete the security check.
3. Submit the form. A successful response means Resend accepted the message for delivery; inbox placement can still depend on the receiving email provider.
4. Check the inbox and spam/junk folder for the message with the Student Handbook PDF attached.
5. Sign in to `https://teetoporb.com/review-admin.html`.
6. Open **Handbook email requests**. The list shows email address, request time and delivery status. Use **Export CSV** to download the current list.

## Privacy and access

The form uses the supplied address only for one-time handbook delivery and internal delivery records. It does not add the address to a marketing list. Request records are protected by row-level security and visible only to authorised review administrators.
