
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

Database Seeding
The repository contains one repeatable development fixture source at `supabase/seed.sql`. It creates exactly 10 vehicles with `DEMO-001` through `DEMO-010` stock numbers, three clearly labeled demo inquiries, vehicle photos, featured flags, and down-payment offer data. Demo VIN values use the `DEMO-VIN-*` prefix and are not real vehicle identifiers.

Run the commands only against a development Supabase project:
```bash
npm run db:seed
npm run db:seed:clean
npm run db:seed:reset
```
The seed and cleanup scripts use `DATABASE_MIGRATION_URL` when provided, otherwise `DATABASE_URL`. Remote databases require typing `DEMO-DATABASE` (or explicitly passing `--yes` after verifying the target); production environments are always blocked. Cleanup deletes only demo inquiries, demo vehicle photos, and vehicles whose stock number begins with `DEMO-`. It never deletes genuine inventory, staff accounts, or sessions.

The dealership upgrade adds `vehicle_deals`, `dealership_settings`, `appointments`, `email_notifications`, and `public_rate_limits`. Public inventory is read through the `published_vehicles` projection, which intentionally excludes VIN. Reviews are served by the configured live provider adapters described below, with the existing profile link retained as a fallback until a source is configured.

Customer reviews
The review system fetches approved provider content live through server-side adapters in `lib/reviews/`. Google Places API (New) is the first supported content provider; Facebook, Yelp, and DealerRater are link-only until official API access or a licensed widget is approved. Review text, ratings, names, and avatars are not stored in Supabase or cached by Next.js. The `review_sources` table stores only provider configuration, profile URLs, permitted external identifiers such as a Google Place ID, enabled state, and display order.

To enable Google reviews:
1. In Google Cloud Console, create/select a billing-enabled project, enable Places API (New), create an API key, and restrict the key to Places API (New). Keep the key server-only; Vercel deployments should use the key through environment variables rather than browser code.
2. Find the dealership's canonical Google Place ID and set `GOOGLE_PLACE_ID` in `.env.local` and in the appropriate Vercel environments. Staff can override the fallback Place ID from Admin → Settings → Review sources.
3. Set `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID`, apply the latest Supabase migration, then open the protected Review sources settings. Add the official profile URL, enable Google Maps, save, and use Check status.
4. Use the public preview link to verify Google Maps attribution, original-review links, the Read all reviews and Leave a review actions, and responsive carousel behavior.

Google review text requires the Place Details Enterprise + Atmosphere SKU and the current published pricing page lists a 1,000-request free usage cap followed by $25 per 1,000 requests in the first volume tier in USD; pricing, credits, quotas, and regional terms can change. The application requests only the rating, count, up to five provider-selected reviews, author attribution, and Google Maps action links. Review content is fetched with `no-store`; the public endpoint uses the existing database-backed rate limiter. Review display must retain visible Google Maps attribution, keep content visually distinct, and link each review to its Google Maps source. Review usage is subject to Google's current Places API policies and service-specific terms.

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
- Pooler errors during migrations: use a direct or session-mode `DATABASE_MIGRATION_URL`; keep the transaction-pooler URL for application requests.
- Images fail to render: verify the stored URL is an HTTPS Supabase Storage URL covered by `next.config.mjs`.
- A deployment uses stale inventory: allow the 60-second revalidation window or perform a staff update, which invalidates the public inventory tag.
