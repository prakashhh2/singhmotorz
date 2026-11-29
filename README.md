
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
Application	Next.js 14, React, TypeScript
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
The application uses PostgreSQL for persistent inventory and authentication data, and Supabase Storage for vehicle photos. Better Auth manages staff credentials and sessions independently of Supabase Auth. A browser-storage development fallback is available when Supabase is not configured.
Database Design
Table	Purpose
vehicles	Vehicle specifications, pricing and listing status
vehicle_photos	Vehicle photo records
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


Local Development
1. Install dependencies
npm install
cp .env.example .env.local
2. Configure environment variables
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-key
DATABASE_URL=your-postgresql-connection-uri
BETTER_AUTH_SECRET=your-generated-secret
BETTER_AUTH_URL=http://localhost:3001
BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3001
Use the exact PostgreSQL connection URI provided by Supabase. Generate the authentication secret with:
openssl rand -base64 32
Never commit .env.local or expose server-only credentials to the browser.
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
Production Readiness and Future Development
The platform is designed for commercial use. Before production launch, the following items remain to be completed or verified:
- End-to-end staff authentication and inventory operation testing.
- Rate-limited customer inquiry submission.
- Audit history for inventory price and status changes.
- Dealership-approved privacy and consent language.
- Verification of dealership contact information, hours, and financing language.
- Production HTTPS configuration and trusted origins.
- Integration with an approved dealership inventory feed or DMS, if available.
The current implementation does not include a CarMax API or external inventory feed integration.