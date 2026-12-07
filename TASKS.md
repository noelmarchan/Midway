# TASKS.md

Build order for Midway version 1. Work top to bottom, one task at a time. Tick a box when the task is done and tested, then add a line to `CHANGELOG.md`. Requirement IDs (R1 to R15) refer to `PRD.md`.

Status key: `[ ]` not started, `[x]` done.

> **Do not deploy yet.** Do not deploy to Vercel (or anywhere else) until the owner says so. Creating the project and installing all dependencies and libraries is allowed and is the first step.

## Current focus: Phase 6 Polish

- [x] Design the 5 screens in Google Stitch (mobile and desktop, with the motion intent from `DESIGN.md`) (implemented as an in-code Next.js design prototype using `DESIGN.md`)
- [x] Check the Stitch designs against the tokens in `DESIGN.md` and update the file where they differ (verified the in-code prototype against the design tokens)
- [ ] Answer the remaining open questions in `PRD.md` (beta region, equal time vs least total, meet-time field)

## Phase 0: Setup

- [x] Create the Next.js app (TypeScript, App Router, Tailwind) with pnpm and add shadcn/ui
- [x] Install all dependencies and libraries in one go:
    - Animation: `framer-motion`, `canvas-confetti` (and `@types/canvas-confetti`)
    - Backend: `@supabase/supabase-js`, `@supabase/ssr`
    - Maps: `maplibre-gl` (types included)
    - Open data: Overpass, Nominatim and OSRM/Valhalla called through server `fetch`, no extra package
    - Tooling: `vitest`, `eslint`, `prettier`
- [x] Set up lint, typecheck and test scripts and confirm `pnpm dev` and `pnpm build` run locally
- [x] Add `.env.example` with variable names only (Supabase URL and anon key, optional Overpass/Nominatim/OSRM endpoints)
- [x] Add design tokens from `DESIGN.md` (colors, radius, spacing, fonts, dark and light)
- [ ] Deploy an empty app to Vercel and confirm HTTPS works (**on hold: do not do this yet**)

## Phase 1: Backend foundation (Supabase)

- [x] Create the Supabase project and link it
- [x] Migration: `rooms`, `participants`, `results` tables (see data model in `PRD.md`)
- [x] Turn on anonymous auth for guests
- [x] Row-level security: only room members can read a room's rows; only the host can change room status or choose a place
- [x] Scheduled job: delete rooms and all related locations after 24 hours (R9)
- [x] Enable Realtime on `participants` and `rooms`

## Phase 2: Screens 1 to 3 (host and guest entry)

- [x] Screen 1 Home (R1)
- [x] Screen 2 Create room: name, generate unguessable link token and short code, Copy and Share (R1)
- [x] Live joined list on Create room
- [x] Screen 3 Join: first name only, store participant ID in the browser, reopening the link returns the same person (R2)
- [x] Home location permission step after explicit tap, with a continue-without-location path; share the fresh session location only into a room (R3)
- [x] Fallback: type an address (geocode) or drop a pin on the map (R3)
- [x] Room full state at 10 people (R8)
- [x] Expired or deleted room state
- [x] Location denied state

## Phase 3: Screen 4 Live room

- [x] Full-screen MapLibre/OpenStreetMap map (mobile sheet, desktop split layout)
- [x] Realtime pins: a glowing avatar pin appears as each person shares location (R4)
- [x] Participant list with status chips: Joined, Location shared, Waiting (R4)
- [x] Join ripple and avatar slide-in animations
- [x] Host-only "Find meet-up spots" button; guests see "Waiting for the host..." (R5)

## Phase 4: Fairness engine

- [x] `src/lib/fairness/`: scoring as pure functions (longest trip, then gap, then total) with unit tests on fixed sample data
- [x] Fairness score formula from `PRD.md`
- [x] `src/lib/openstreetmap/places`: nearby search for 10 to 15 open candidates around the centroid, widen radius if too few
- [x] `src/lib/openstreetmap/routes`: one route-matrix request using OSRM or Valhalla for all people and candidates
- [x] `POST /api/find-spots`: check the caller is the host, compute, save top 3 to `results`, set room status to searching then results ready (R6)
- [x] Estimated travel label per person (estimated road time, no live-traffic claim)
- [x] "Leave by" time per person
- [x] Warning when one person's trip is much longer
- [x] No-spots-found handling (scale the centroid search radius with participant spread up to 30 km, prioritize the 15 nearest candidates, then show the state)
- [x] Cache results per room and add provider usage and fallback alerts

## Phase 5: Screen 5 Top 3 and confirmation

- [x] Map with numbered spot markers and everyone's pins
- [x] 3 `SpotCard`s, best one labeled "Fairest", with fairness ring, per-person ETA, distance and traffic dot (R6)
- [x] Dashed straight-line map connectors draw when a card is selected (clearly labeled; not road routes)
- [x] Host-only "Choose this spot" (R7)
- [x] Confirmation view: final spot, "Leave by" per person, "Open in Maps" deep link (R7)
- [x] Confetti and glowing checkmark on confirm
- [x] Realtime: everyone sees the confirmation at the same time

## Phase 6: Polish

- [x] Replace the sparse demo map tiles with a detailed OpenStreetMap street style while keeping Midway's glowing map effects
- [x] Configure MapLibre's v6 worker asset URL for Next.js and Turbopack
- [x] Verify the caller's Supabase access token in host-only API routes
- [x] Surface safe Supabase auth failure details when a host API rejects a token
- [x] Report network failures reaching Supabase Auth as retryable service errors instead of 401s
- [x] Add authenticated table grants required by room creation and the host results flow, keeping row access constrained by RLS
- [x] Apply the table-privilege migration to the linked Supabase project (confirmed by owner)
- [x] Fix participant insert RLS so a room's first member can join without room-read policy recursion
- [x] Apply the participant-insert RLS migration to the linked Supabase project (confirmed by owner)
- [x] Fix room creation so initial inserts do not depend on membership reads or a host-only update before the host exists
- [x] Search animation: same-page map darkens in place, participant pins pulse sequentially, then slow branching blue paths follow rendered OpenStreetMap streets as junctions light up and a green route tracer loops until results or errors arrive
- [x] Card stagger, counting number and ring animations
- [x] Reduced-motion version of every animation
- [x] Light mode pass
- [x] Accessibility pass: focus rings, contrast, text labels for traffic and status
- [x] Error states on every screen
- [x] Accept pasted invite links and short codes in Home's join field; show retryable room errors for rejected network requests
- [x] Route guest joins through a constrained `join_room` RPC that validates the member, room status, expiry, and capacity; save location atomically with the participant
- [x] Reload the room roster after a guest joins so RLS-hidden preview data is refreshed as a room member
- [x] Use one OSRM matrix request for candidate routes and return recoverable JSON errors while restoring room status on failed searches
- [x] Show the realtime participant roster on the create-room screen and bound OpenStreetMap provider requests with specific retry errors
- [x] Identify Midway's Overpass requests with an application User-Agent and request JSON responses
- [x] Use a documented global Overpass instance and refresh room data after realtime connects, with a visible-tab recovery refresh
- [x] Replace the stale local Overpass endpoint override and report non-JSON provider responses with safe content-type details
- [x] Send the documented site referrer to Overpass and report the responding host when it serves an HTML page
- [x] Fall back once to a regional Overpass instance when the configured endpoint returns HTML or malformed data; keep explicit rate-limit and access-denied responses visible
- [x] Track active room members and remove inactive rooms after 30 minutes, while keeping the 24-hour maximum lifetime
- [x] Apply the inactive-room cleanup migration to the linked Supabase project (confirmed by owner)
- [x] Apply the secure guest-join RPC migration to the linked Supabase project (confirmed by owner)
- [x] Responsive layouts for Home, create, join, live room, results, confirmation, and modal across phone, tablet, and desktop breakpoints
- [ ] Test on real phones (iOS Safari and Android Chrome) with location on and off

## Phase 7: Beta

- [x] Write `README.md` (install, env keys, run, deploy)
- [ ] Write `PRIVACY.md` and show a short privacy note in the join flow
- [ ] Run with 3 to 4 real groups, record notes in `DECISIONS.md`
- [ ] Tune traffic thresholds and the warning rule
- [ ] Check metrics in `PRD.md`: join-to-location rate, results time, fairness gap

## Later (version 2, do not build yet)

- [ ] Add person manually (R10)
- [ ] Recalculate prompt for late joiners (R11)
- [ ] Travel mode per person (R12)
- [ ] Traffic "at meet time" and a meet-time field (R13)
- [ ] Voting, filters, "Equal time" vs "Least total" toggle (R14)
- [ ] "On my way" live status and a native app (R15)
