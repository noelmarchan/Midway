# Midway

Midway is a mobile-first Next.js app that helps a group choose a fair meet-up spot based on estimated road travel times. It uses Supabase for anonymous room membership and live updates, MapLibre with OpenStreetMap data for maps, Overpass for candidate places, Nominatim for address lookup, and OSRM for estimated routes. Version 1 has no paid map, places, geocoding, or routing provider and does not use live traffic.

## Requirements

- Node.js 20.9 or newer (required by the installed Next.js version)
- pnpm 10 (the repository pins pnpm 10.28.2)
- A Supabase project with anonymous sign-ins enabled

## Set up locally

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the required Supabase values. PowerShell users can run:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. In Supabase, apply the migrations in `supabase/migrations/`. With the Supabase CLI installed and authenticated, link the project and push its migrations:

   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref YOUR_PROJECT_REF
   pnpm exec supabase db push
   ```

   Enable anonymous sign-ins in the Supabase Auth settings. The migrations create the room tables, RLS policies, cleanup job, and Realtime setup.

4. Start the development server:

   ```bash
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Browser geolocation works on `localhost` and on HTTPS deployments. Choose **Continue without location** to use the address fallback.

## Environment variables

Required in `.env.local` and in each Vercel environment where the app runs:

| Key | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL from **Project Settings → API Keys** (for example, `https://YOUR_PROJECT_REF.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The project's public/anon API key from **Project Settings → API Keys**. A `sb_publishable_...` key is suitable. This key is intended for browser use; database access is controlled by RLS. |

Optional provider endpoint overrides. Leave these unset to use the public defaults configured by the app:

| Key | Default |
| --- | --- |
| `OVERPASS_API_URL` | `https://overpass.private.coffee/api/interpreter` |
| `NOMINATIM_API_URL` | `https://nominatim.openstreetmap.org` |
| `OSRM_API_URL` | `https://router.project-osrm.org` |

These endpoints are used by server-side requests. Public OSM services have usage policies and capacity limits; use a suitable attributable provider if that becomes a problem. Do not put private credentials in `NEXT_PUBLIC_` variables. Midway does not need a Supabase service-role key in the browser.

## Scripts

```bash
pnpm dev        # run the local development server
pnpm lint       # run ESLint
pnpm typecheck  # run TypeScript checks
pnpm test       # run the unit tests
pnpm build      # create a production build
pnpm start      # run the production build locally
```

## Deploy to Vercel

1. Import the Midway Git repository into Vercel and select the Next.js framework preset. The default build command is `pnpm build`; leave the output directory at the Next.js default.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables** for Production and Preview as needed. Optional provider endpoint overrides can be added there as server environment variables.
3. Redeploy after changing environment variables. Vercel supplies HTTPS, which browser geolocation requires outside localhost.
4. Confirm Supabase anonymous sign-in is enabled and all migrations have been applied to the linked Supabase project.

No paid providers or Supabase service-role credentials are needed for the version 1 client.

## Product behavior

- A person explicitly taps to allow location on Home; Midway keeps the fix in `sessionStorage` for up to 30 minutes and only shares it with a room they create or join. They can continue without GPS and enter an address in a room.
- Hosts search for exactly three places. Results are ranked by lowest longest trip, then the smallest fastest-to-slowest gap, then the lowest total trip time.
- Route times are estimates and do not include live traffic. Dashed lines on the map are straight-line guides, not road geometry.
- Rooms and their location data are cleaned up after 24 hours or when the host confirms a place.
