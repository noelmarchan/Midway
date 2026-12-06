# Changelog

All notable changes to Midway are recorded here, newest first. Format follows [Keep a Changelog](https://keepachangelog.com), and versions follow semantic versioning.

## [Unreleased]

### Added

- Supabase project linked and local CLI configuration initialized for project `czosvtwsngjltwsstfdl`.
- Enabled Supabase anonymous sign-ins for guest participants.
- Added the hosted Supabase core schema migration for `rooms`, `participants`, and `results`.
- Added hosted RLS policies for room membership and host-only room/result changes.
- Added a pg_cron room cleanup job every 15 minutes, plus immediate deletion when a room is confirmed.
- Enabled Supabase Realtime publication for `participants` and `rooms`.
- Implemented Screen 1 Home with Start a meet-up and join-by-room-code flows.
- Implemented Screen 2 room creation with anonymous auth, reusable invite token, short code, Copy, and Share.
- Implemented the remaining Screen 3 join flow: realtime participant list, browser participant persistence, GPS/address location, room-full, expired, and location-denied states.
- Implemented Phase 3 live room: MapLibre/OpenStreetMap map, realtime participant pins, status chips, join motion, and host-only find-spots control.
- Implemented Phase 4 fairness engine: pure ranking, Overpass candidates, OSRM estimates, host-only find-spots API, leave-by values, warnings, no-spots handling, and result caching.
- Free-provider architecture decision: MapLibre GL JS, OpenStreetMap, Overpass, Nominatim, and OSRM/Valhalla with no paid provider in version 1; travel estimates do not claim live traffic.
- In-code design prototype for all five Midway screens, including mobile sheet and desktop split layouts, room states, and `DESIGN.md` tokens.
- Phase 0: Next.js App Router and Tailwind setup, pnpm dependencies, shadcn/ui, lint/typecheck/test scripts, environment template, and Midway design tokens.
- Planning files: `PRD.md`, `CLAUDE.md`, `DESIGN.md`, `TASKS.md`, `CHANGELOG.md`.

## [0.0.0] - 2026-12-06

### Added

- Initial product requirements document for Midway.
