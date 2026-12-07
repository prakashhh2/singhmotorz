<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Singh Motorz repository instructions

## Project overview

- This is the Singh Motors dealership website and staff dashboard, built with Next.js 16.5.0, React 19, TypeScript, and the App Router.
- Public features include inventory browsing, vehicle details, inquiries, appointments, financing, dealership information, legal pages, metadata, robots, and sitemap routes.
- The protected staff area manages vehicles, photos, deals, appointments, leads, and dealership settings.
- Use the version-matched documentation under `node_modules/next/dist/docs/` for Next.js behavior. Read the relevant guide before changing framework APIs or conventions.

## Architecture and directory layout

- `app/`: App Router pages, layouts, metadata, and `app/api/**/route.ts` Route Handlers. Public pages live at the top level; staff pages live under `app/admin/(protected)/`.
- `components/`: reusable public and staff UI. Interactive components explicitly begin with `'use client'`.
- `lib/`: server data access, Supabase clients, PostgreSQL pooling, Better Auth, security checks, API error helpers, mappings, settings, and domain utilities.
- `proxy.ts`: Next.js request proxy that redirects admin requests without a session cookie to `/admin/login`. It is not the authorization boundary.
- `supabase/migrations/`: ordered, timestamped SQL migrations for PostgreSQL schema, RLS policies, storage policies, views, and functions. `supabase/seed.sql` is development-only demo data.
- `scripts/`: TypeScript operational CLIs for staff provisioning and guarded demo database operations.
- `tests/`: Node test runner regression tests, currently focused on security and production invariants.
- `public/`: static assets. `app/globals.css` contains the Tailwind layers and the site design system.

## Coding standards

- Keep TypeScript strict and use the existing `@/*` path alias. Follow the surrounding single-quote, semicolon, and concise component style.
- Use descriptive camelCase for variables/functions, PascalCase for React components/types, and kebab-case URL segments. Keep domain field names aligned with the existing database/API shapes unless a mapping is explicit.
- Reuse existing components, data helpers, security utilities, API error handling, and cache invalidation patterns before adding new abstractions or dependencies.
- Do not duplicate database queries, auth checks, validation, or UI patterns. Keep changes narrowly scoped and do not alter unrelated dealership behavior.

## Server/client boundaries

- Treat App Router pages and layouts as Server Components by default. Keep database, Better Auth, secret credentials, and privileged Supabase access on the server.
- Add `'use client'` only where browser state, effects, event handlers, or browser-only APIs are required. Pass serializable data from server pages into client components.
- Never import server-only modules or secrets into client components. Browser code may use only public `NEXT_PUBLIC_*` values and public APIs.
- Prefer server data loading in pages and the existing Route Handlers for mutations; follow current `fetch` and cache behavior instead of inventing a second data path.

## Database and migrations

- Supabase PostgreSQL is the source of truth for inventory, inquiries, appointments, deals, settings, and Better Auth tables. The app uses Supabase clients for public/server data and a TLS-verified `pg` pool for Better Auth and operational server work.
- Preserve RLS, least-privilege grants, storage policies, and public projection views. Public vehicle/settings queries must not expose VIN, ownership, notification addresses, or other private operational fields.
- Add an ordered, additive migration under `supabase/migrations/` for schema changes. Make it safe to apply once, preserve existing records, add constraints/indexes/policies as needed, and update related mappings/types/routes.
- Review migrations before applying them. Never drop data, reset a remote database, or run demo cleanup against production without explicit approval. Use `supabase db push --remote --dry-run` before a remote push.
- Use `supabase/seed.sql` and `npm run db:seed*` only with a verified development database; the scripts' confirmation and production guards are intentional.

## Authentication and authorization

- Better Auth owns staff identities, password accounts, sessions, recovery tokens, and rate limiting. Public registration is disabled; staff accounts are provisioned through `npm run staff`.
- `proxy.ts` provides an early navigation redirect only. Every protected API handler and server operation must independently call `getStaffContext` and return an appropriate unauthorized response.
- State-changing admin requests must continue to validate `isTrustedMutationOrigin` before the staff check, then validate payloads and enforce the existing staff authorization path.
- Keep Better Auth server configuration, provisioning credentials, `BETTER_AUTH_SECRET`, database URLs, and Supabase secret credentials server-only. Do not weaken cookie, origin, rate-limit, or session-revocation protections.

## API design and error handling

- Implement API endpoints as App Router Route Handlers using `Request`/`NextResponse` and the existing route structure. Validate all untrusted body, form, query, file, ID, date, URL, and enum inputs at the boundary.
- Preserve the existing JSON error shape (`{ error: string }`) and meaningful 4xx/5xx status codes. Return safe user-facing messages; do not send raw database, auth, stack, or provider errors to clients.
- Log server failures with enough context to diagnose them without logging credentials, tokens, passwords, full connection strings, or sensitive customer data.
- Preserve idempotency, rate limiting, cache tags, `revalidatePath`, and `revalidateTag` behavior for appointment, inquiry, inventory, deal, and settings mutations.
- Review integrations live under `lib/reviews/` and must use the shared provider adapter types. Google Places review data is fetched server-side with `GOOGLE_PLACES_API_KEY` and a permitted Place ID, returned with Google Maps attribution and original-review links, and never persisted in Supabase or Next.js cache.
- Only add provider adapters for official APIs, licensed widgets, or explicitly approved content usage. Unsupported providers remain profile links; never scrape or fabricate review content. Keep the public `/api/reviews` request rate-limited and no-store.

## Environment variables and secrets

- Use `.env.example` as the authoritative variable inventory and update it when configuration changes. Local secrets belong in untracked `.env.local`; never commit `.env`, `.env.local`, credentials, tokens, private keys, or generated secret values.
- Only values intentionally safe for the browser may use `NEXT_PUBLIC_`: the Supabase URL/publishable key and public site/dealership settings. `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `DATABASE_MIGRATION_URL`, `DATABASE_CA_CERT_BASE64`, `BETTER_AUTH_SECRET`, provisioner credentials, and email API keys are server-only.
- `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID` are server-side configuration. Restrict the Google key to the Places API (New), never prefix it with `NEXT_PUBLIC_`, and do not place it in `review_sources` or any client bundle.
- Keep PostgreSQL TLS verification enabled with the supplied CA and `rejectUnauthorized: true`. Do not add URL parameters or configuration that downgrade certificate or hostname verification.

## UI and responsive design

- Reuse the established Tailwind classes, `app/globals.css` design tokens, Lucide icons, `next/image`, and existing layout/component patterns. Keep public and staff interfaces visually consistent with the Singh Motors branding.
- Build mobile-first responsive layouts, preserve keyboard/focus states and semantic labels, provide useful image alt text, and avoid introducing arbitrary colors, spacing, or one-off controls when an existing pattern fits.
- Keep remote image hosts aligned with `next.config.mjs`; do not bypass `next/image` security or add broad host wildcards without a concrete need.

## Validation and delivery

- Before declaring work complete, run the narrowest relevant checks and then the full applicable suite: `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build`. `npm run check:production` additionally runs npm audits and is the release check when network access and build environment variables are available.
- Add or update regression coverage for non-trivial security, API, data-shape, or migration behavior. Do not claim database-backed flows were tested when no configured database was available.
- Review `git diff` and `git status` before handoff. Keep generated Next.js managed blocks intact and do not commit build output or unrelated user changes.
- Existing commits use short imperative/conventional prefixes such as `feat(...)`, `test:`, and `add`; follow that style for new commits when a commit is requested. Do not create commits unless explicitly asked.

## Deployment requirements

- Production deploys target Vercel with no `vercel.json`; configure environment variables separately for Development, Preview, and Production.
- Apply and verify Supabase migrations before deploying application code. Never run migrations from a Vercel build command. Use a separate preview project/database where possible and never point previews at production inventory.
- Production must use the HTTPS Better Auth URL/trusted origins, secure secrets, the Supabase CA certificate, and a verified `RESEND_FROM_EMAIL`/`RESEND_API_KEY` when appointment or recovery email delivery is enabled.
- Run `npm run check:production`, verify staff login and authorization, inventory CRUD/photo storage, public inventory visibility, inquiries, appointments, cache invalidation, and deployment environment configuration before release.

## Agent behavior

- Read this file and any more-specific nested `AGENTS.md` before modifying files. Understand the current architecture and inspect callers/tests before implementing a change.
- Prefer the smallest maintainable change that reuses existing code. Avoid unnecessary dependencies, duplicate utilities, speculative abstractions, and unrelated refactors.
- Never expose credentials or sensitive environment variables. Avoid destructive database operations without explicit user approval.
- Consult documentation matching the installed Next.js version, especially `node_modules/next/dist/docs/`, rather than relying on outdated framework knowledge.
- Validate changes with the applicable checks above and report any unavailable checks, configuration limitations, or remaining risks honestly.
