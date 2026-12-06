# STRUCTURE.md

Folder structure for Midway. Create files where this document says, and keep this file updated when the layout changes. Screens map to `DESIGN.md`; requirements map to `PRD.md`.

## Project tree

```
midway/
├── CLAUDE.md                  rules for the AI agent (read first)
├── PRD.md                     product requirements
├── DESIGN.md                  design tokens, motion, components
├── TASKS.md                   build order and status
├── STRUCTURE.md               this file
├── CHANGELOG.md               what changed, newest first
├── README.md                  install, env keys, run (write last)
├── .env.example               variable names only, no real keys
├── .env.local                 real keys, never committed
├── docs/
│   ├── ARCHITECTURE.md        data flow and diagrams (when code exists)
│   ├── DECISIONS.md           why we chose X over Y
│   └── PRIVACY.md             what location data is stored and for how long
├── public/
│   ├── logo.svg
│   ├── og-image.png           link preview image for WhatsApp and Messenger
│   └── icons/
├── supabase/
│   └── migrations/            SQL: tables, RLS policies, 24-hour cleanup job
└── src/
    ├── app/
    │   ├── layout.tsx         fonts, theme, global providers
    │   ├── globals.css        design tokens (colors, radius, spacing)
    │   ├── error.tsx          recoverable route-level runtime error state
    │   ├── page.tsx           Screen 1: Home
    │   ├── create/
    │   │   └── page.tsx       Screen 2: Create room (host)
    │   ├── room/
    │   │   └── [token]/
    │   │       ├── page.tsx   Screens 3 to 5, chosen by room status and role
    │   │       └── loading.tsx invite-route loading state
    │   └── api/
    │       ├── find-spots/
    │       │   └── route.ts   host only: fairness scoring, saves top 3
    │       └── geocode/
    │           └── route.ts   address to coordinates (fallback for denied location)
    ├── components/
    │   ├── ui/                shadcn/ui primitives (button, input, dialog), ThemeProvider and ThemeToggle
    │   ├── glass/             GlassCard, BottomSheet
    │   ├── map/               MapView, MapPin, SpotMarker, RouteLine
    │   ├── room/              InviteShare, ParticipantList, StatusChip,
    │   │                      LocationPermissionCard, AddressFallback
    │   ├── results/           SpotCard, FairnessRing, EtaRow, ConfirmView
    │   ├── feedback/          LoadingState, RadarLoader, EmptyState, ErrorState
    │   └── motion/            shared variants and spring settings
    ├── lib/
    │   ├── supabase/          client.ts (browser), server.ts (server)
    │   ├── fairness/          score.ts, rank.ts, traffic.ts, *.test.ts
    │   ├── openstreetmap/     places.ts, routes.ts, geocode.ts (server only)
    │   ├── location/          session.ts (temporary Home-to-room location handoff)
    │   ├── room/              token.ts, participant.ts
    │   └── utils.ts
    ├── hooks/
    │   ├── useRealtimeRoom.ts     live participants and room status
    │   ├── useGeolocation.ts      browser location and permission state
    │   └── useReducedMotion.ts
    └── types/
        └── index.ts           Room, Participant, Spot, Eta, TrafficLevel
```

## The room page

`/room/[token]` is one route that shows a different screen depending on who is looking and what state the room is in:

| Condition | Screen shown |
| --- | --- |
| No participant yet on this device | Screen 3: Join and location |
| Room status `open` | Screen 4: Live room |
| Room status `searching` | Loading state (radar sweep) |
| Room status `results` | Screen 5: Top 3 spots |
| Room status `confirmed` | Screen 5: Confirmation view |
| Room expired or deleted | Expired state |
| 10 people already in | Room full state |

Host-only buttons are hidden for guests in the UI and also rejected on the server.

## Where things go

| If you are adding | Put it in |
| --- | --- |
| A new screen or route | `src/app/` |
| A server endpoint | `src/app/api/<name>/route.ts` |
| A reusable visual piece | `src/components/<area>/` |
| Scoring or ranking logic | `src/lib/fairness/` with a test beside it |
| A call to Overpass, OSRM/Valhalla or Nominatim | `src/lib/openstreetmap/` (server only) |
| A database change | a new file in `supabase/migrations/` |
| A shared animation setting | `src/components/motion/` |
| A color, radius or spacing value | `src/app/globals.css` tokens, and `DESIGN.md` |
| A type used in more than one file | `src/types/index.ts` |

## Rules

- Files in `src/lib/openstreetmap/` are imported only by server code. Never import them in a client component.
- Components never call Supabase or Google directly for scoring; they use hooks or the API routes.
- Naming: components in `PascalCase.tsx`, hooks as `useThing.ts`, everything else in `kebab-case.ts` or `camelCase.ts` consistently within a folder.
- One component per file. Keep a component under about 150 lines; split it if it grows.
- Tests sit next to the file they test as `name.test.ts`.
- Do not create folders not listed here without updating this file first.
