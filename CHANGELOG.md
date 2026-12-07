# Changelog

All notable changes to Midway are recorded here, newest first. Format follows [Keep a Changelog](https://keepachangelog.com), and versions follow semantic versioning.

## [Unreleased]

### Fixed

- Scaled the candidate search radius with participant spread up to 30 km and prioritized the 15 nearest candidates for groups meeting across distant towns.
- Added a single location-matched regional Overpass fallback when the configured endpoint returns an HTML or malformed response; explicit rate-limit and access-denied responses still surface directly.
- Added Midway's site referrer to Overpass requests and made HTML-response errors identify the responding host and required endpoint.
- Replaced the stale local Overpass endpoint override with the documented global endpoint and clarified non-JSON provider response errors without exposing response bodies.
- Switched the default place-search endpoint to the documented global Private.coffee Overpass instance; refresh room data when Realtime subscribes and poll visible room tabs as a recovery path.
- Added participant activity heartbeats and an inactive-room cleanup rule, preserving the existing 24-hour expiration and immediate confirmed-room deletion.
- Confirmed with the owner that the inactive-room cleanup and secure guest-join RPC migrations are applied to the linked Supabase project.
- Added a descriptive Midway User-Agent and JSON Accept header to Overpass requests to address HTTP 406 rejections.
- Replaced the create-room screen's hard-coded host row with the live participant roster; bounded Overpass and OSRM requests and surfaced safe provider-specific errors for failed searches.
- Fixed guest room rosters by reloading participants after the join RPC grants room membership; reduced meet-up search route requests to one OSRM matrix call and return JSON errors with room-status recovery when a provider fails.
- Fixed Home's join flow to accept room codes, bare invite tokens, or pasted room links; caught rejected room lookup requests and added immediate loading feedback for invite routes.
- Tightened create-page grid sizing on mobile to prevent intrinsic-width content from pushing the form beyond the viewport.
- Routed guest joins through a constrained, atomic `join_room` function to avoid direct participant inserts being rejected by RLS; kept accepted GPS or address coordinates in the same join transaction.
- Constrained create-page invite controls to the mobile card width.
- Replaced the sparse MapLibre demo basemap with OpenFreeMap Bright for clearer streets and place labels; retained participant glow and search effects.
- Reported Supabase Auth fetch failures as retryable 503 responses, keeping them distinct from invalid caller tokens.
- Added token-free auth failure details to host API responses to distinguish missing tokens from Supabase-rejected tokens.
- Fixed live-room MapLibre worker loading with an explicit bundled worker URL, and fixed host API authentication to verify the supplied Supabase access token.
- Reworked participant-join RLS to check room status, expiry, and capacity through a narrowly scoped security-definer function, allowing the host's first participant insert without opening room reads.
- Added the missing authenticated table privileges for rooms, participants, and results while retaining RLS controls; added the host-only results delete policy required when recalculating spots.
- Fixed room creation RLS failures by assigning generated room and host participant IDs up front, avoiding a pre-membership `RETURNING` read and the circular host update.

### Added

- Replaced the radar overlay with a same-page search animation inspired by the supplied prototype: the existing map darkens in place, participant pins pulse one by one, blue branches snake along rendered OpenStreetMap streets and light up junctions, and a slower green tracer loops toward the midpoint until search completes; the HUD identifies the animation as illustrative.
- Added the project README with local setup, Supabase migrations and auth, environment variables, scripts, deployment steps, and version 1 behavior.
- Added a Home location permission step with an explicit user action, a 30-minute session-only location handoff into created or joined rooms, and a continue-without-location path.
- Expanded phone and tablet layouts across Home, create, join, live room, results, confirmation, and the join modal; added safe-area spacing and short-screen map sheet sizing.
- Added reusable, retryable error states for room loading and incomplete results, a route-level runtime error screen, and surfaced location-save failures through the location fallback state.
- Completed an accessibility pass with keyboard-operable ranked map markers, visible pressed state, 44px map controls and marker targets, modal Escape/focus handling, and higher-contrast text tokens.
- Added a persistent dark/light theme toggle across the home, create-room, and room screens; tuned light-mode input, map fallback, modal, and button colors.
- Added reduced-motion handling across participant rows, result cards, fairness rings, search radar, map pins, confirmation glow, and confetti.
- Added staggered spot-card entrances and animated fairness ring and score count-up, with immediate final values for reduced-motion users.
- Added the shared search loading state with an animated radar sweep and participant-colored lines converging on the room midpoint.
- Completed Phase 5 room confirmation sync: the rooms Realtime event reloads the selected place for joined members, switching their screens to the shared confirmation.
- Added a one-time confetti burst and glowing confirmation checkmark; confetti is skipped when reduced motion is requested.
- Added the confirmed spot view with per-person leave-by times and an Open in Maps directions link; room updates carry the selected spot to each member.
- Added a host-verified choose-spot API that stores the selected result and confirms the room; only the host sees the selection action.
- Added selectable result cards that draw dashed, participant-colored straight-line map guides to the selected spot, with an explicit label that these are not road routes.
- Added the top three ranked spot cards with a Fairest label, fairness score, per-person estimated ETA and distance, and explicit no-live-traffic labeling.
- Added ranked spot markers to the room map, framed alongside participant pins, and load saved results into the live room client.
- Supabase project linked and local CLI configuration initialized for project `czosvtwsngjltwsstfdl`.
- Confirmed with the owner that the pending authenticated table-privilege and participant-insert RLS migrations were applied to the linked Supabase project.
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
