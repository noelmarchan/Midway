# DESIGN.md

Design system for Midway. Use these tokens everywhere. Do not hard-code colors, sizes or durations in components.

## Look and feel

Clean, friendly, futuristic but not cluttered. Map first: the map fills the screen and panels float over it as frosted glass. Dark mode is the default; the header toggle switches to a saved light-mode preference.

Use the OpenFreeMap Bright OpenStreetMap style for detailed, recognizable streets and place labels. During search, keep the current page and map in place, darken the existing map, pulse each participant location in order, then animate blue pathfinding branches along the rendered street geometry, light up junctions, and cycle a slower green route tracer until search completes. The animation follows real map streets while remaining an illustration of the search process, not the final routed trip.

## Color tokens

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--bg` | `#0B1220` | `#F6F8FB` | Page background |
| `--surface` | `rgba(255,255,255,0.08)` | `rgba(255,255,255,0.72)` | Glass cards and sheets |
| `--surface-border` | `rgba(255,255,255,0.15)` | `rgba(15,23,42,0.10)` | Glass edges |
| `--text` | `#F1F5F9` | `#0F172A` | Main text |
| `--text-muted` | `#94A3B8` | `#475569` | Secondary text |
| `--primary` | `#14B8A6` | `#0D9488` | Teal: main brand, links, active states |
| `--primary-text` | `#14B8A6` | `#0F766E` | Accessible teal text |
| `--accent` | `#F97316` | `#EA580C` | Orange: fairness ring, main buttons |
| `--traffic-good` | `#22C55E` | `#16A34A` | Light traffic |
| `--traffic-good-text` | `#22C55E` | `#15803D` | Accessible green text |
| `--traffic-warn` | `#F59E0B` | `#D97706` | Moderate traffic |
| `--traffic-bad` | `#EF4444` | `#DC2626` | Heavy traffic |
| `--search-network` | `#3B82F6` | `#2563EB` | Blue illustrative route options during search |
| `--search-surface` | `rgba(5,11,27,0.94)` | `rgba(5,11,27,0.94)` | Dark search HUD and loading backdrop |
| `--search-text` | `#E2F0FF` | `#E2F0FF` | Text and tracer highlight on the dark search screen |
| `--search-glow` | `#86EFAC` | `#86EFAC` | Green tracer highlight |
| `--input-bg` | `rgba(255,255,255,0.08)` | `rgba(255,255,255,0.92)` | Form fields |
| `--map-surface` | `#101A2B` | `#E8EEF4` | Map fallback and preview surface |
| `--backdrop` | `rgba(0,0,0,0.72)` | `rgba(15,23,42,0.32)` | Modal backdrop |
| `--accent-foreground` | `#0B1220` | `#0F172A` | Text on orange primary actions |

**Participant colors** (assign in join order, loop after 10): `#14B8A6`, `#F97316`, `#A78BFA`, `#F472B6`, `#38BDF8`, `#FACC15`, `#4ADE80`, `#FB7185`, `#60A5FA`, `#E879F9`.

Rules:
- Orange is only for the fairness ring and primary action buttons. Do not use it elsewhere.
- Never rely on color alone for traffic. Pair the dot with a text label (Light, Moderate, Heavy).
- Text on glass must keep at least 4.5:1 contrast.

## Typography

- Font: Plus Jakarta Sans (fallback: system sans-serif).
- Sizes: 12 (caption), 14 (body small), 16 (body), 20 (card title), 28 (screen title), 40 (fairness number).
- Weights: 400 body, 600 titles and buttons, 700 big numbers.

## Spacing, shape, depth

- Spacing scale on a 4 px grid: 4, 8, 12, 16, 24, 32, 48.
- Radius: 12 for inputs and chips, 20 for cards, 28 for bottom sheets, full for avatars and pins.
- Touch targets at least 44 x 44 px. Primary buttons are full width on mobile.
- Shadow: one soft shadow only, `0 8px 32px rgba(0,0,0,0.25)` in dark, lighter in light mode.

## Glassmorphism recipe

```
background: var(--surface);
backdrop-filter: blur(20px) saturate(140%);
border: 1px solid var(--surface-border);
border-radius: 20px;
```

If `backdrop-filter` is unsupported, fall back to a solid `--bg` at 92% opacity.

## Layout

- Home starts with an explicit location permission step and a clear continue-without-location option. Never open the browser permission dialog automatically.
- **Mobile (default):** full-screen map, bottom sheet for content. The sheet has a drag handle and 2 snap points (peek, expanded).
- **Desktop (1024 px and up):** map fills the right side; a 400 px left panel holds controls and results.
- Safe-area insets respected on phones.
- Home, create, join, live-room, results, confirmation, and modal layouts must fit narrow phones, short screens, tablets, and desktop widths without horizontal overflow.

## Motion

Use Framer Motion. Keep every animation under 600 ms unless noted. All of them are disabled or simplified when `prefers-reduced-motion` is on.

| Where | Effect | Timing |
| --- | --- | --- |
| Screen change | Fade and 12 px slide | 250 ms, ease-out |
| Map pin appears | Drop in with soft bounce, then a pulsing glow ring in the person's color | spring: stiffness 300, damping 18; glow loops every 2 s |
| New person joins | Ripple spreads from their pin; avatar slides into the list | ripple 700 ms; slide 250 ms |
| Finding spots (loading) | Keep the same page and map view; darken the existing map in place, pulse participant pins one by one, then slowly draw blue branches following rendered street geometry and light their junctions while a green focus route repeats until search completes | pin pulse 360 ms with 280 ms stagger; branch cycles 7 s, network flow 12 s, tracer 8–11 s; reduced motion stops movement |
| Top 3 cards appear | Slide up one after another | spring: stiffness 260, damping 24; 80 ms stagger |
| Fairness ring | Ring draws from 0 to its value; number counts up | 900 ms, ease-out |
| Route line | Draws itself along the path when a card is selected | 700 ms |
| Traffic dot | Gentle pulse; red pulses faster | green and amber 2 s; red 1 s |
| Primary button | Subtle gradient shine on hover; scale to 0.97 on press | 150 ms |
| Host confirms spot | Confetti burst and glowing checkmark | confetti 1.2 s |

Reduced motion: replace movement with a simple fade, stop looping pulses, skip confetti.

## Components

| Component | Notes |
| --- | --- |
| `GlassCard` | Base container using the glass recipe |
| `BottomSheet` | Mobile content sheet with drag handle and 2 snap points |
| `Avatar` | Circle with initial and participant color; ring when location is shared |
| `MapPin` | Avatar pin with glow ring; spot markers are numbered 1 to 3 |
| `ParticipantList` | Rows with avatar, name, status chip (Joined, Location shared, Waiting) |
| `StatusChip` | Small pill; text always visible |
| `FairnessRing` | Animated ring with percent in the center; orange |
| `SpotCard` | Place photo, name, type, rating, `FairnessRing`, one `EtaRow` per person, host-only choose button |
| `EtaRow` | Avatar, ETA, distance, traffic dot with label |
| `PrimaryButton` | Orange, full width on mobile, shine and press effects |
| `LocationPermissionCard` | Friendly ask with "Allow location" and an "Enter an address instead" link |
| `EmptyState`, `ErrorState`, `LoadingState` | One of each is required for every screen |

## Screen map (version 1)

1. **Home**: logo, tagline "Meet fair, not far.", "Start a meet-up", "Have a code? Join".
2. **Create room (host)**: name field, invite link and code with Copy and Share, live joined list.
3. **Join and location (guest)**: host and meet-up name, first-name field, location permission card, address fallback, privacy note.
4. **Live room**: full-screen map with pins, participant list, host-only "Find meet-up spots", guests see "Waiting for the host...".
5. **Top 3 spots**: map with numbered markers, 3 `SpotCard`s (best is "Fairest"), then the confirmation view with "Leave by" per person and "Open in Maps".

States to design for each: loading, location denied, no spots found, room full.

## Accessibility

- All interactive elements are keyboard reachable with a visible focus ring in `--primary`.
- Map pins and spot markers have text alternatives in the participant and spot lists.
- Status and traffic are never conveyed by color alone.
