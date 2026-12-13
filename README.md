
- Public vehicle inventory and individual vehicle detail pages.
- Vehicle specifications, pricing, mileage, features, and photo galleries.
- Financing, dealership information, and contact pages.
- Automatic display of published inventory and updated vehicle availability.
Staff Dashboard
- Secure email and password authentication.
- Create, edit, and delete vehicle listings.
- Manage Draft, Available, Pending, and Sold statuses.
- Bulk vehicle status updates.
- Update pricing and featured listings.
- Upload multiple vehicle photos and select cover images.
- Validate required listing information before publication.
- Dedicated leads and settings views.
Authentication and Security
- Better Auth for staff authentication and session management.
- Server-side staff account provisioning with no public registration.
- A single staff access level for dealership operations.
- Server-validated sessions and protected administrative routes and APIs.
- PostgreSQL Row Level Security policies.
- Login rate limiting and server-only privileged credentials.
- Password reset and session revocation through the staff CLI.
- Optional email-based password recovery through Resend.
Technology Stack
Layer	Technology
Application	Next.js 16, React 19, TypeScript
Database	Supabase PostgreSQL
Authentication	Better Auth
File storage	Supabase Storage
Email recovery	Resend (optional)
Database migrations	Supabase CLI
Staff provisioning	TypeScript CLI


System Architecture
```mermaid
flowchart TD
    Customer[Customer] --> Public[Public dealership website]
    Staff[Dealership staff] --> Login[Staff login]
    Login --> Auth[Better Auth]
    Auth --> Dashboard[Protected staff dashboard]
    Public --> App[Next.js server and data layer]
    Dashboard --> App
    App --> DB[(Supabase PostgreSQL)]
    App --> Storage[Supabase Storage]
    Auth --> DB
    CLI[Staff provisioning CLI] --> Auth
```
The application uses PostgreSQL for persistent inventory, inquiries, and authentication data, and Supabase Storage for vehicle photos. Better Auth manages staff credentials and sessions independently of Supabase Auth. Supabase is the only source of dynamic inventory and inquiry data; missing or failed database reads show an error state instead of demo fixtures.
Database Design
Table	Purpose
vehicles	Vehicle specifications, pricing and listing status
vehicle_photos	Vehicle photo records
inquiries	Customer inquiries submitted from the public site
staff_profiles	Staff profile records
user	Better Auth users
account	Authentication accounts
session	Authentication sessions
verification	Verification and recovery tokens
rateLimit	Authentication rate limiting


Vehicle images are stored in the vehicle-photos Storage bucket.
Application Routes
Public routes	Staff routes
/	/admin/login
/inventory	/admin/vehicles
/inventory/[slug]	/admin/leads
/financing	/admin/settings
/about	
/contact	
/appointments	/admin/dashboard
/privacy	/admin/deals
/terms	/admin/appointments


Local Development
1. Use Node.js 20.9 or newer and install dependencies
npm install
cp .env.example .env.local
2. Configure environment variables
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-server-only-secret-key
DATABASE_URL=your-supavisor-transaction-pooler-uri
DATABASE_CA_CERT_BASE64=base64-encoded-supabase-root-ca
BETTER_AUTH_SECRET=your-generated-secret
BETTER_AUTH_URL=http://localhost:3001
BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3001
NEXT_PUBLIC_SITE_URL=http://localhost:3001
Use the exact PostgreSQL connection URI provided by Supabase. Generate the authentication secret with:
openssl rand -base64 32
Never commit .env.local or expose server-only credentials to the browser.

For PostgreSQL TLS verification, download the root certificate from Supabase Dashboard → Database Settings → SSL Configuration, then encode the PEM file as one line. On Linux use `base64 -w 0 prod-ca-2021.crt`; on macOS use `base64 < prod-ca-2021.crt | tr -d '\n'`. Set the resulting value as `DATABASE_CA_CERT_BASE64` in `.env.local` and in Vercel for every environment that uses the Supabase database. The application always uses TLS with `rejectUnauthorized: true`, preserves hostname verification, and removes conflicting `sslmode`, `sslrootcert`, `sslcert`, and `sslkey` URL parameters before creating the pool.

Production verification
Run `npm run check:production` before a release. It audits production and development dependencies, runs ESLint, TypeScript checks, regression tests, and creates a production build. The check requires network access for npm advisory data and a configured build environment; it does not apply database migrations or deploy the application.
3. Apply database migrations
For a new Supabase environment:
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --remote --dry-run
npx supabase db push --remote
The migrations configure inventory, storage, database policies, and the Better Auth schema. The commands above use the remote flag supported by the project's current CLI workflow.
4. Provision a staff account
npm run staff -- create staff@example.com "Staff Name"
Enter a strong password when prompted. Public account registration is disabled.

Additional staff management commands:
npm run staff -- reset USER_ID
npm run staff -- revoke USER_ID
Reset and revoke operations require provisioner authentication. See .env.example for supported configuration.
5. Start the application
npm run dev -- -p 3001
- Public website: http://localhost:3001
- Staff login: http://localhost:3001/admin/login
Inventory Management
The platform currently supports manual vehicle entry, including VIN, stock number, year, make, model, trim, price, mileage, body style, color, engine, transmission, drivetrain, fuel type, MPG, features, description, and photos. Published vehicles are displayed in the public inventory; drafts remain restricted to staff.

Vehicle photo uploads
Vehicle photos are processed in the browser before they leave the staff device. JPEG, PNG, WebP, HEIC, and HEIF files are accepted; HEIC/HEIF decoding is loaded only when needed. Images are orientation-corrected, stripped of EXIF metadata, resized down to a maximum 1920px long edge, and encoded as WebP or JPEG under the 1 MB storage limit (the optimizer targets roughly 200–500 KB when the image content allows it). Original files are never sent through a Next.js or Vercel request body.

After processing, the protected `/api/admin/uploads/sign` route creates a short-lived, staff-bound upload session and signed Supabase Storage upload URL. The browser uploads directly to the existing `vehicle-photos` bucket, then `/api/admin/vehicles/[id]/photos` verifies the session, object metadata, size, and ownership before attaching the image to `vehicle_photos`. Unfinished sessions expire after 30 minutes and are cleaned up when a later upload is signed. Migration `202612120010_vehicle_upload_sessions.sql` must be applied before using this flow.

The Admin → Vehicles editor supports drag-and-drop, file browsing, previews, upload status, retry, removal, reorder, and cover-photo selection. No new environment variables are required. If a session was created before the database migration was applied, apply the migration and retry the upload from the vehicle editor.

Vehicle detail pages
Public vehicle detail pages use the explicit `published_vehicles` and `published_vehicle_photos` projections. VIN and storage paths are not included in public vehicle data. The detail view displays all populated public specifications already supported by the schema, preserves description line breaks, lists stored features, provides a responsive gallery/lightbox with keyboard and touch navigation, and recommends up to four related published vehicles from the existing inventory. No vehicle-detail migration is required beyond the public-surface migration `202612120011_admin_public_surface_hardening.sql`.

Dealership profile and local SEO
The public site uses the `public_dealership_settings` projection for the business name, contact details, address, Central Time hours, Google links, owner-editable services/financing copy, social URLs, and SEO fields. Migration `202612130012_dealership_settings_expansion.sql` adds these fields without replacing non-empty settings. Admin → Settings is organized into general information, contact, hours, social, Google Business Profile, services/financing, SEO, and private appointment-notification sections. Unverified social URLs remain empty and are hidden publicly. The production canonical URL is `https://www.singhmotor.com`; update `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_URL`, and trusted origins per environment.

Database Seeding
The repository contains one repeatable development fixture source at `supabase/seed.sql`. It creates exactly 10 vehicles with `DEMO-001` through `DEMO-010` stock numbers, three clearly labeled demo inquiries, vehicle photos, featured flags, and down-payment offer data. Demo VIN values use the `DEMO-VIN-*` prefix and are not real vehicle identifiers.

Run the commands only against a development Supabase project:
```bash
npm run db:seed
npm run db:seed:clean
npm run db:seed:reset
```
The seed and cleanup scripts use `DATABASE_MIGRATION_URL` when provided, otherwise `DATABASE_URL`. Remote databases require typing `DEMO-DATABASE` (or explicitly passing `--yes` after verifying the target); production environments are always blocked. Cleanup deletes only demo inquiries, demo vehicle photos, and vehicles whose stock number begins with `DEMO-`. It never deletes genuine inventory, staff accounts, or sessions.

The dealership upgrade adds `vehicle_deals`, `dealership_settings`, `appointments`, `email_notifications`, and `public_rate_limits`. Public inventory is read through the `published_vehicles` projection, which intentionally excludes VIN. Reviews are stored in Supabase and read through the `published_reviews` projection; provider adapters remain available for approved source connection checks.

Customer reviews
Reviews are imported or added by authenticated staff in Admin → Reviews and persisted in the `reviews` table. The public site reads only the `published_reviews` projection, so no Google Places API request is needed to render testimonials and private review-management fields are not exposed. Imports must contain customer feedback Singh Motors is authorized to republish; the application does not fabricate reviews or scrape Google Maps.

JSON imports accept an array (or `{ "reviews": [] }`) with `author_name`, `rating`, `review_text`, `review_date`, and `source`. Optional fields are `source_url`, `external_review_id`, `is_published`, and `is_featured`. CSV imports use those same snake_case headers. Duplicate external IDs and matching name/date/text combinations are rejected by database unique indexes and skipped by the import route.

Set the Google business review URL in Admin → Settings → Google review URL. The public section uses it for the “Read More Reviews on Google” and “Write a Google Review” links. Imported review ratings are displayed per review and are never presented as the dealership's overall Google rating. Existing Google/Facebook/Yelp/DealerRater provider configuration remains available under Settings for approved connection checks and profile links; it is not required for public review display.

Admin authentication
The admin shell is rendered only by `app/admin/(protected)/layout.tsx`, after the server validates the Better Auth session and confirms the Better Auth user has the existing `admin` staff role and is not banned or expired. `/admin/login`, `/admin/forgot-password`, and `/admin/reset-password` use a separate authentication layout and never render staff navigation. The existing `/reset-password` URL remains available for compatibility.

Administrative API handlers use `requireStaffContext()` independently of the proxy. Missing sessions return 401, authenticated non-staff accounts return 403, and unavailable auth/database configuration fails closed with 503. The proxy only provides early navigation redirects and private no-store headers. Public Supabase access is limited to published projection views; migration `202612120011_admin_public_surface_hardening.sql` removes public access to base vehicle and photo tables.

Appointment setup requires `RESEND_API_KEY` and a verified `RESEND_FROM_EMAIL` for delivery. Email failures are recorded without invalidating the saved appointment. The notification destination is stored privately in `dealership_settings.appointment_notification_email` and is never included in the public settings projection.
Production Readiness and Future Development
Before production launch, still verify end-to-end staff authentication, vehicle CRUD, Storage uploads, inquiry handling, approved dealership contact/financing copy, HTTPS trusted origins, and any required inventory-feed integration. The application does not include a CarMax API or external inventory feed integration.
The current implementation does not include a CarMax API or external inventory feed integration.

Vercel Deployment
1. Create or select a Supabase project and apply the migrations before launching the site:
```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --remote --dry-run
npx supabase db push --remote
```
Do not run migrations from a Vercel build. If a migration tool cannot use the transaction pooler, provide a direct or session-mode connection as `DATABASE_MIGRATION_URL` for that command only.

2. Import the GitHub repository into Vercel. Vercel detects the Next.js framework automatically; no `vercel.json` is required.

3. Add these variables in Vercel for Development, Preview, and Production as appropriate:

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable/anon key.
- `SUPABASE_SECRET_KEY`: server-only Supabase secret/service-role-compatible key.
- `DATABASE_URL`: Supabase Supavisor transaction-pooler URL, normally port `6543` with `pgbouncer=true`.
- `BETTER_AUTH_SECRET`: a random secret of at least 32 bytes.
- `BETTER_AUTH_URL`: the exact public origin for that deployment.
- `BETTER_AUTH_TRUSTED_ORIGINS`: comma-separated origins allowed to use staff authentication.
- `NEXT_PUBLIC_SITE_URL`: the canonical public site URL.

The Supabase URL and publishable key may be exposed to the browser. `SUPABASE_SECRET_KEY`, `DATABASE_URL`, and `BETTER_AUTH_SECRET` must never use a `NEXT_PUBLIC_` prefix. Preview deployments should use a separate Supabase project (recommended) or a separate database/schema and matching credentials; do not point previews at production inventory.

4. Set `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`, and `NEXT_PUBLIC_SITE_URL` to the production HTTPS domain in Production. Add the Vercel preview origin to the Preview values, not to the production values. Better Auth uses secure cookies automatically in production.

5. Deploy. In development, inventory reads bypass the Next.js data cache. In production, public inventory is cached for 60 seconds and cache tags are invalidated after staff vehicle create, update, or delete operations. Staff responses are request-time and are not cached.

Create the first staff account after the database is migrated:
```bash
npm run staff -- create staff@example.com "Staff Name"
```
Run this locally with production credentials or from a protected operational environment; do not add provisioning credentials to a client bundle or a Vercel build command.

Troubleshooting
- Authentication returns 503: check `DATABASE_URL`, `BETTER_AUTH_SECRET`, and production `BETTER_AUTH_URL`.
- Login redirects back to the login page: confirm the domain is present in `BETTER_AUTH_TRUSTED_ORIGINS` and that the site uses HTTPS in production.
- Inventory is empty: verify migrations, the Supabase publishable key, RLS policies, and that vehicles are not still `Draft`.
- Uploads fail: confirm the `vehicle-photos` bucket and storage policies were created by the inventory migration, and that `SUPABASE_SECRET_KEY` is server-only.
- Vehicle photo signing returns an error: apply all pending migrations, including `202612120010_vehicle_upload_sessions.sql`, then sign in again and retry. The browser must also have the public Supabase URL and publishable key configured.
- Admin routes redirect unexpectedly or inventory photos are unavailable: apply `202612120011_admin_public_surface_hardening.sql` before deploying the application code, then confirm the staff account was provisioned with the `admin` role.
- Pooler errors during migrations: use a direct or session-mode `DATABASE_MIGRATION_URL`; keep the transaction-pooler URL for application requests.
- Images fail to render: verify the stored URL is an HTTPS Supabase Storage URL covered by `next.config.mjs`.
- A deployment uses stale inventory: allow the 60-second revalidation window or perform a staff update, which invalidates the public inventory tag.
