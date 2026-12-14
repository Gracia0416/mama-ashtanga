# Mama Ashtanga

A small, static website for Wirni's yoga classes in USJ 5, Subang Jaya. It runs directly on GitHub Pages with no build step.

## Project structure

```text
.
├── index.html       Home page
├── about.html       Wirni's story and qualifications
├── book.html        Class selection and booking request
├── location.html    Class location and map
├── styles.css       Shared site styles
├── script.js        Shared navigation and page interactions
├── booking.js       Live booking, availability, and cancellation flow
├── assets/          Site images and logo
├── docs/            Product planning and backlog
└── supabase/        Database migrations, seed data, and database tests
```

## Run locally

The pages can be opened directly in a browser. For more reliable local testing, serve the directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## End-to-end booking tests

Install the development dependency once, then run the Playwright suite:

```sh
npm install
npm run test:e2e
```

Playwright starts the local website automatically and tests the complete two-person booking, confirmation, private management link and cancellation flow on mobile and desktop. API responses are mocked, so the tests do not write to staging or production.

Run the separate read-only hosted staging check with:

```sh
npm run test:e2e:staging
```

It serves the frontend locally, verifies that localhost is paired only with the staging Supabase project, loads real staging availability, and checks that staging email Auth is enabled. It does not request an OTP or create a booking. In GitHub Actions it is available through **Run workflow** rather than on every PR, keeping external staging availability out of the required mocked test gate.

The test framework is split by responsibility:

```text
tests/
├── booking-flow-and-confirmation.spec.js  Booking, confirmation and returning access
├── booking-availability.spec.js  Capacity and duplicate-booking responses
├── booking-cancellation.spec.js  Cancellation-policy scenarios
├── student-authentication.spec.js  Email OTP, persistence and sign-out
├── fixtures/booking-data.js      Reusable students, sessions and booking data
├── pages/booking-page.js         Booking-page actions and locators
├── pages/my-bookings-page.js     Management-page actions and locators
└── support/mock-booking-api.js   Shared API interception helper
```

Keep business expectations in the spec, browser interactions in page objects, stable example records in fixtures, and HTTP mocking in support helpers.

## Pull request checks

GitHub Actions runs the same Playwright suite whenever a pull request targeting `main` is opened or updated. The workflow installs the locked Node packages and Playwright Chrome before running all mobile and desktop scenarios. If a test fails, open the failed **Playwright booking flow** run in the repository's **Actions** tab to read its logs and download the seven-day failure report.

After the first workflow run, configure a `main` branch ruleset in GitHub to require the **Mobile and desktop booking tests** check before merging. This turns the automated test from a visible warning into a release gate.

## Current booking flow

The booking page reads upcoming sessions from the development Supabase API. A visitor can choose a live session, see remaining capacity, enter contact and payment preferences, and create a database booking. The confirmation provides a private management link for viewing or cancelling the booking and an optional prepared WhatsApp message to Wirni.

The database performs the final 24-hour and capacity checks while locking the session, so simultaneous requests cannot overbook a class.

## Backend direction

The next version should store class sessions and bookings in a database. A practical first version can use Supabase for a hosted Postgres database and a small API, while keeping these static pages as the frontend.

See [the product backlog](docs/BACKLOG.md) for the proposed releases and open decisions, and [the database guide](docs/DATABASE.md) for a visual explanation of the schema, booking flow, and security model.

The deployed development API is documented in [the booking API guide](docs/API.md).
The email OTP environment, tests and release gate are documented in [the student authentication guide](docs/STUDENT-AUTH.md).
The complete happy path, unhappy paths, API calls, and environment status are summarized in [the booking flow one-pager](docs/BOOKING-FLOW.md).

Suggested data model:

- `class_types`: name, duration, capacity, price, and whether the class is active
- `class_sessions`: class type, start time, location, status, and optional capacity override
- `bookings`: session, customer name, phone, note, status, and creation time

The backend must enforce capacity in a transaction. The frontend should read available sessions from the API and submit bookings to it; WhatsApp can remain as an optional confirmation step.

Do not put database service keys or other secrets in `script.js`. Local `.env` files are ignored by Git, while a future `.env.example` may document required variable names safely.

The initial Supabase schema is versioned in `supabase/migrations`. It exposes only privacy-safe class availability to browser clients. Booking creation, email confirmation, and cancellation mutations are reserved for protected server endpoints so customer data and business rules cannot be bypassed from the browser.

Group classes run Tuesday from 10:30 AM to 11:30 AM and Thursday from 7:00 PM to 8:00 PM Malaysia time. Each class costs RM40 per person and has six places. The schedule migration seeds twelve weeks and closes previously offered times to new bookings. Email verification and automatic confirmation delivery remain follow-up work.

## Publish

In the GitHub repository settings, open **Pages**, choose **Deploy from a branch**, and publish the `main` branch from `/(root)`. GitHub Pages will redeploy after each push to `main`.
