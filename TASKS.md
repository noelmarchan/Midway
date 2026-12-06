# TASKS.md

Build order for Midway version 1. Work top to bottom, one task at a time. Tick a box when the task is done and tested, then add a line to `CHANGELOG.md`. Requirement IDs (R1 to R15) refer to `PRD.md`.

Status key: `[ ]` not started, `[x]` done.

> **Do not deploy yet.** Do not deploy to Vercel (or anywhere else) until the owner says so. Creating the project and installing all dependencies and libraries is allowed and is the first step.

## Current focus: Design first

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
- [ ] Scheduled job: delete rooms and all related locations after 24 hours (R9)
- [ ] Enable Realtime on `participants` and `rooms`

## Phase 2: Screens 1 to 3 (host and guest entry)

- [ ] Screen 1 Home (R1)
- [ ] Screen 2 Create room: name, generate unguessable link token and short code, Copy and Share (R1)
- [ ] Live joined list on Create room
- [ ] Screen 3 Join: first name only, store participant ID in the browser, reopening the link returns the same person (R2)
- [ ] Location permission card right after joining (R3)
- [ ] Fallback: type an address (geocode) or drop a pin on the map (R3)
- [ ] Room full state at 10 people (R8)
- [ ] Expired or deleted room state
- [ ] Location denied state

## Phase 3: Screen 4 Live room

- [ ] Full-screen MapLibre/OpenStreetMap map (mobile sheet, desktop split layout)
- [ ] Realtime pins: a glowing avatar pin appears as each person shares location (R4)
- [ ] Participant list with status chips: Joined, Location shared, Waiting (R4)
- [ ] Join ripple and avatar slide-in animations
- [ ] Host-only "Find meet-up spots" button; guests see "Waiting for the host..." (R5)

## Phase 4: Fairness engine

- [ ] `src/lib/fairness/`: scoring as pure functions (longest trip, then gap, then total) with unit tests on fixed sample data
- [ ] Fairness score formula from `PRD.md`
- [ ] `src/lib/openstreetmap/places`: nearby search for 10 to 15 open candidates around the centroid, widen radius if too few
- [ ] `src/lib/openstreetmap/routes`: one route-matrix request using OSRM or Valhalla for all people and candidates
- [ ] `POST /api/find-spots`: check the caller is the host, compute, save top 3 to `results`, set room status to searching then results ready (R6)
- [ ] Estimated travel label per person (estimated road time, no live-traffic claim)
- [ ] "Leave by" time per person
- [ ] Warning when one person's trip is much longer
- [ ] No-spots-found handling (widen radius, then show the state)
- [ ] Cache results per room and add provider usage and fallback alerts

## Phase 5: Screen 5 Top 3 and confirmation

- [ ] Map with numbered spot markers and everyone's pins
- [ ] 3 `SpotCard`s, best one labeled "Fairest", with fairness ring, per-person ETA, distance and traffic dot (R6)
- [ ] Route line draws when a card is selected
- [ ] Host-only "Choose this spot" (R7)
- [ ] Confirmation view: final spot, "Leave by" per person, "Open in Maps" deep link (R7)
- [ ] Confetti and glowing checkmark on confirm
- [ ] Realtime: everyone sees the confirmation at the same time

## Phase 6: Polish

- [ ] Loading state: radar sweep and lines toward the midpoint
- [ ] Card stagger, counting number and ring animations
- [ ] Reduced-motion version of every animation
- [ ] Light mode pass
- [ ] Accessibility pass: focus rings, contrast, text labels for traffic and status
- [ ] Error states on every screen
- [ ] Test on real phones (iOS Safari and Android Chrome) with location on and off

## Phase 7: Beta

- [ ] Write `README.md` (install, env keys, run, deploy)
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
