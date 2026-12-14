# Student email OTP release guide

## What PR1 adds

Students may browse and select classes while signed out. Before submitting a booking they must request and verify a one-time code sent to their email. The verified session persists across reloads, fills the booking email from the account, and can be explicitly signed out. The Edge Function independently validates the bearer token and matching email.

This PR verifies identity only. Linking `bookings.user_id`, account-scoped **My bookings**, and cross-device booking history belong to the next PR.

## Browser configuration

`auth-config.js` contains Supabase publishable keys, which are intentionally public browser credentials. It never contains a service-role key. Localhost uses staging project `wsgfpvajgxjypvmifukv`; GitHub Pages uses production project `nvkbobgmrxkjttjvxddl`.

## Hosted Supabase configuration

For both staging and production:

1. Enable the Email provider and allow email signups.
2. Open **Authentication → Email Templates**.
3. Update both **Confirm signup** (new students) and **Magic Link** (returning students) to contain `{{ .Token }}` instead of only `{{ .ConfirmationURL }}`.
4. Keep the OTP expiry and resend interval within the agreed security policy.
5. Configure custom SMTP before production release.

The local Supabase equivalents are versioned in `supabase/templates/confirmation.html`, `supabase/templates/magic-link.html` and `supabase/config.toml`. Hosted templates can be updated through the Dashboard or with an explicitly reviewed Supabase CLI config push; they are not changed by a database migration.

## Automated tests

```sh
npm run test:e2e
npm run test:e2e:staging
deno test tests/booking-api-auth.test.ts
deno check --node-modules-dir=auto supabase/functions/booking-api/index.ts
```

The required PR suite mocks email delivery and verifies OTP request, successful verification, session persistence, sign-out, verified-email submission and server authorization failures. It creates no hosted users or bookings.

The staging suite is read-only. It verifies that the local frontend is paired with staging, real class availability loads, email Auth is enabled and signups are allowed. It cannot prove inbox delivery.

## Manual staging sign-off

Use a non-team test inbox after configuring both staging email templates:

1. Open `http://localhost:8000/book.html` and select an available class.
2. Request a code and confirm the inbox receives a numeric OTP.
3. Enter the code and confirm the verified email becomes read-only.
4. Refresh and confirm the session remains signed in.
5. Sign out and confirm booking submission is locked again.
6. Try an incorrect and an expired code; neither may create a session.
7. Confirm a signed-in booking request carries the verified identity and that an unsigned direct API request receives `401`.

Do not merge to production until this real-inbox staging check succeeds. Fully automated delivery testing requires a programmable test inbox provider; add its credentials only as GitHub environment secrets, never to repository files.
