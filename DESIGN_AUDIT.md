# Singh Motors production design audit

## Scope

Audited the App Router homepage, inventory browser, vehicle detail route, financing, contact, about, appointment, reviews, navigation, footer, settings, public Supabase projections, SEO routes, and regression tests. Existing Supabase, Better Auth, signed-upload, lead, financing, appointment, and review architecture was preserved.

## Findings and fixes

| Priority | Issue | Root cause | Resolution |
| --- | --- | --- | --- |
| P0 | Public data could fail when projections were not migrated | Public inventory reads `published_vehicle_photos` and `published_vehicles`; the database migration must be applied remotely | Kept explicit projection access and documented the required remote migration sequence |
| P1 | Featured Vehicles and Fresh Arrivals could repeat the same cars | Homepage used two independent slices of the same inventory array | Fresh arrivals now exclude featured vehicle IDs and only published `Available` vehicles are used |
| P1 | Inventory discovery state was lost on refresh/share | Filters lived only in React state | Search, make, body, price, mileage, availability, and sort now map to URL parameters |
| P1 | Duplicate or poorly formatted features | Admin input and mapper accepted repeated strings | Features are trimmed and case-insensitively deduplicated before public/admin mapping and persistence |
| P1 | Review buttons could point to the same URL and branding said “Motorz” | Review section accepted one fallback URL and contained stale copy | Read and write URLs are separate settings; public copy consistently uses Singh Motors |
| P1 | Social placeholders could appear publicly | Legacy footer rendered placeholder text for empty settings | Public social controls render only configured URLs |
| P2 | Homepage hero was always generic stock photography | Hero used a fixed Unsplash URL | Hero prefers the first published vehicle image and falls back only when inventory has no usable image |
| P2 | Vehicle cards did not provide a clear next action | Cards relied on the whole-card link and lacked a visible CTA | Added an accessible “View vehicle” action label and improved alt text |
| P2 | Utility contact information was not consistently visible | Header loaded settings but the utility strip was hidden on overlay pages | Added a compact forest-green utility bar with location, hours status, and clickable phone |

## Design decisions

- Kept the Singh Motors logo, forest-green/olive palette, warm neutral backgrounds, and existing typography.
- Added a compact homepage vehicle search with make, body style, price, and category links.
- Added a financing conversion panel without claiming approval or performing a credit check.
- Kept contact, hours, and services in the centralized settings model; the previously removed duplicate homepage location block remains removed.
- Kept public inventory limited to explicit Supabase projections; VIN and storage paths remain private.
- Kept reviews server-loaded from `published_reviews`; no demo review fixture was added and no production review row was deleted without approval.

## Files changed in this phase

- `app/page.tsx`, `app/globals.css`
- `components/Header.tsx`, `components/ReviewSection.tsx`, `components/VehicleCard.tsx`, `components/InventoryBrowser.tsx`
- `lib/vehicle-mapper.ts`
- `app/api/admin/vehicles/route.ts`, `app/api/admin/vehicles/[id]/route.ts`
- `tests/homepage-regression.test.mjs`

The existing settings, SEO, public-footer, vehicle-detail, migration, and security changes from the previous implementation were preserved.

## Database and deployment

No new migration was required for these UI and mapping fixes. Apply pending migrations before production, especially `202612120011_admin_public_surface_hardening.sql` and `202612130012_dealership_settings_expansion.sql`:

```bash
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

Do not run migrations from a Vercel build command.

## SEO and security verification

- Canonical domain is configured as `https://www.singhmotor.com` through metadata, sitemap, robots, and environment examples.
- Admin and API routes remain disallowed from robots indexing.
- AutoDealer JSON-LD contains business address and hours but no fabricated rating or aggregate review data.
- Public vehicle responses continue to use explicit allowlists and exclude VIN/private photo storage paths.
- No public social link is emitted for an unconfigured account.

## Validation

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed.
- `npm test`: passed, including security, vehicle, financing, review, settings, and homepage regression tests; optional HTTP auth tests remain environment-dependent.
- `npx next build --webpack`: passed in the available environment.

## Limitations and owner confirmation

- No browser automation or Lighthouse runner was available in this workspace, so exact viewport screenshots and performance scores were not measured.
- Official social URLs were not reliably discoverable and remain empty until the owner confirms them.
- Business hours, Google Place ID, financing wording, warranty wording, and original dealership claims should be confirmed by the owner before launch.
- Existing production database rows, including any demo reviews already imported into Supabase, were not deleted or unpublished automatically. Staff should review Admin → Reviews before publishing.
