# CLAUDE.md

Project rules for Midway. Read this first in every session, then read the file that matches your task.

## What Midway is

A mobile-first web app. A host creates a room and shares one link. Guests join with a first name and allow location. The host taps "Find meet-up spots" and the app returns the 3 places with the fairest live-traffic travel time for everyone.

## Read before working

| Task | Read |
| --- | --- |
| Anything about scope or behavior | `PRD.md` (source of truth; requirement IDs R1 to R15) |
| Any UI, styling or animation | `DESIGN.md` |
| Where a file or folder should go | `STRUCTURE.md` |
| What to build next | `TASKS.md` |
| Finishing a step | Update `TASKS.md` and `CHANGELOG.md` |

If these files disagree with a request, ask before changing direction.

## Stack

- Next.js (App Router) with TypeScript, strict mode
- Tailwind CSS and shadcn/ui
- Framer Motion for animation; canvas-confetti for the confirmation burst
- Supabase: Postgres, Realtime, anonymous auth, row-level security (RLS)
- Google Maps JavaScript API (map), Google Places API (New), Google Routes API (route matrix with traffic)
- Hosting: Vercel and Supabase. Package manager: pnpm

## Folder layout

Short version below. The full tree, naming rules and "where things go" table are in `STRUCTURE.md`.

```
src/app/                  routes (home, create, room/[token])
src/app/api/find-spots/   server route: fairness scoring
src/components/           UI components (one folder per screen area)
src/lib/supabase/         client and server Supabase helpers
src/lib/fairness/         scoring logic (pure functions, unit tested)
src/lib/google/           Places and Routes wrappers (server only)
supabase/migrations/      SQL migrations, including RLS and the cleanup job
```

## Commands

```
pnpm dev          run locally
pnpm lint         lint
pnpm typecheck    tsc --noEmit
pnpm test         unit tests
pnpm build        production build
```

Run `pnpm lint`, `pnpm typecheck` and `pnpm test` before calling a task done.

## Product rules (do not break)

1. **Guests never sign up.** Use Supabase anonymous auth and a participant ID stored in the browser.
2. **One reusable link per room.** Reopening it returns the person to their own participant, never a duplicate.
3. **Host-only actions are enforced on the server and by RLS**, not just hidden in the UI: "Find meet-up spots" and "Choose this spot".
4. **Room cap is 10.** The 11th person sees "Room is full".
5. **Exactly 3 results**, ranked. The best one is labeled "Fairest".
6. **Ranking order:** lowest longest trip, then smallest gap between fastest and slowest, then lowest total time. Details are in `PRD.md`.
7. **Version 1 scope:** car travel only, traffic "now" only, no voting, no filters. Do not build P1 or P2 items unless asked.

## Security and privacy

- Google API keys for Places and Routes are used on the server only. Never expose them to the browser. The Maps JavaScript key is the only browser key and must be restricted by HTTP referrer.
- Never put real keys in any file that gets committed. Use `.env.local` and keep names listed in `.env.example`.
- Collect location only after the person allows it. Store it only for the room.
- Rooms and all their locations are deleted after 24 hours or when the host confirms.
- RLS: only members of a room can read that room's rows. Link tokens are long and unguessable.

## Code style

- TypeScript strict, no `any` without a comment explaining why.
- Keep scoring logic in `src/lib/fairness/` as pure functions with unit tests (use fixed sample coordinates and ETAs).
- Small components, one job each. Colors and spacing come from design tokens in `DESIGN.md`, never hard-coded.
- Every screen needs loading, error, and empty states.
- Respect `prefers-reduced-motion` on every animation.
- Keep API calls cheap: one route-matrix request per search, 10 to 15 candidates, cache results per room.

## Working agreement

- Work one task from `TASKS.md` at a time. Mark it done when finished.
- After each task, add a line to `CHANGELOG.md` under "Unreleased".
- If something in `PRD.md` is unclear or missing, ask instead of guessing.
- Open questions in `PRD.md` stay open until the owner answers them. Default to Google Maps for both map and data.
