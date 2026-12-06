# Midway PRD

Date: 2026-12-06

## Overview

Midway is a mobile-first web app that takes everyone's current location from one shared link and suggests the 3 meet-up spots with the fairest estimated road travel time instead of the geographic midpoint. Version 1 uses free, open mapping and routing services and does not use a paid map or traffic provider.

**Problem.** Groups of friends and family argue about where to meet, and the "middle" on a map is often a 40-minute drive for one person and 15 for another once traffic is counted.

**Solution.** The host creates a room and shares one link. Each guest enters a first name and allows location. The host taps one button and the app returns the top 3 places, each with every person's ETA, traffic level and a fairness score.

### Goals

- A guest goes from opening the link to sharing location in 2 taps, with no signup.
- Everyone sees the same live room, with pins appearing as people join.
- The top 3 spots balance estimated road travel time for 3 to 10 people.
- The interface feels modern: smooth motion, glass panels, glowing pins.

### Non-goals for version 1

- Continuous live tracking while people travel.
- Voting, filters, and travel-mode choice (car is the default).
- Native iOS and Android apps.
- Accounts, friend lists, and saved history.

## Users and scenarios

The two user roles are the host, who creates the room and decides, and the guest, who joins from a link with no account.

| Role | Who | What they do | What they can't do |
| --- | --- | --- | --- |
| Host | The person organizing the meet-up | Creates the room, shares the link, taps "Find meet-up spots", chooses the final spot | Nothing; the host controls the room |
| Guest | Friends, family, coworkers (2 to 9 more people) | Opens the link, enters a name, shares location, sees the results | Start the search or choose the spot |

**Scenarios**

- Four friends in different parts of the city want dinner on Friday and no one wants to cross town.
- A family of six, spread across two towns, picks a halfway restaurant for a weekend lunch.
- A guest denies location access and types an address instead.

## Core user flow

```mermaid
flowchart LR
    A[Open Home] --> B{Allow location?}
    B -- yes --> C[Save location in this browser session]
    B -- no --> D[Continue without location]
    C --> E[Create or join a room]
    D --> E
    E --> F{Share GPS in this room?}
    F -- yes --> G[Live room map]
    F -- no --> H[Address or pin]
    H --> G
    G --> I[Host finds spots]
    I --> J[Top 3 spots shown]
    J --> K[Host chooses spot]
    K --> L[All get directions]
```

Everyone opens the same reusable link; a guest who denies location types an address or drops a pin, and rejoins the same live room. Only the host starts the search and picks the spot.

## Functional requirements

Version 1 (P0) covers the 5 screens and the one-button flow; P1 and P2 are later releases.

| ID | Requirement | Priority |
| --- | --- | --- |
| R1 | Host creates a room with a name and gets one reusable invite link and a short code (e.g. MID-4821) | P0 |
| R2 | Guest joins with only a first name; the browser stores a participant ID so reopening the link returns them to their own spot | P0 |
| R3 | Home offers browser location after an explicit user tap, with a continue-without-location path. Keep the fresh fix in this browser session for up to 30 minutes; share it only when creating or joining a room. If unavailable or declined, allow an address or pin fallback | P0 |
| R4 | Live room map shows a glowing pin per person, appearing in real time, with a status per person (Joined, Location shared, Waiting) | P0 |
| R5 | Only the host sees "Find meet-up spots"; guests see "Waiting for the host..." | P0 |
| R6 | The app returns exactly 3 ranked spots with fairness score, per-person estimated ETA, distance and estimated/normal traffic label | P0 |
| R7 | Host taps "Choose this spot"; everyone sees the confirmation with a "Leave by" time and an "Open in Maps" button | P0 |
| R8 | Room size capped at 10; an 11th person sees "Room is full" | P0 |
| R9 | Rooms and all locations are deleted after 24 hours or after the host confirms | P0 |
| R10 | Host can add a person manually (for someone without data or location) | P1 |
| R11 | Late joiner prompt to the host: "Anna joined. Recalculate?" | P1 |
| R12 | Travel mode per person (car, motorbike, transit, walk) | P1 |
| R13 | Traffic "now" vs "at meet time", and a meet-time field | P1 |
| R14 | Voting by guests, place-type filters, "Equal time" vs "Least total" toggle | P2 |
| R15 | Live "On my way" status while traveling; native app with push notifications | P2 |

## Fairness algorithm

The app ranks candidate places by how even and how short everyone's estimated road trip is, then returns the best 3. It runs on the server so provider requests remain controlled and external API usage stays cacheable.

1. **Find the search area.** Compute the centroid of all participant locations and search around it, widening the radius if too few places are found.
2. **Get candidates.** Pull about 10 to 15 open places (malls, restaurants, parks, plazas, cinemas and public landmarks) from Overpass/OpenStreetMap near that area.
3. **Get travel times.** Send participants and candidates to OSRM or a self-hosted Valhalla routing service in a route-matrix request. Result: an estimated road ETA for every person to every place.
4. **Score each candidate.** Rank by these keys in order:
    1. Lowest longest trip, so no one travels far more than the rest.
    2. Smallest gap between the fastest and slowest traveler.
    3. Lowest total travel time.
5. **Return the top 3.** The best is labeled "Fairest"; each shows per-person ETA, distance, traffic dot and "Leave by" time.

The fairness score shown on each card is a 0 to 100 value that falls as the gap between the longest and shortest trip grows:

```latex
score = 100 \times \left(1 - \frac{t_{max} - t_{min}}{t_{max}}\right)
```

Here t_max and t_min are the longest and shortest estimated ETA among participants for that place. Version 1 does not claim live traffic: it may label delays as Estimated, Normal or unavailable. Live traffic levels require an optional paid provider upgrade and are not a version 1 requirement.

**Warning rule.** If one person's estimated trip is much longer than the others at every candidate, the results show a note such as "Ben's trip is much longer, try another spot".

## Screens and UX

Version 1 has 5 screens, designed mobile first, with a desktop layout that puts the map on the right and controls on the left.

| # | Screen | Key content |
| --- | --- | --- |
| 1 | Home | Logo, tagline "Meet fair, not far.", "Start a meet-up", "Have a code? Join" |
| 2 | Create room (host) | Meet-up name, invite link and code with Copy and Share, live list of joined people |
| 3 | Join and location (guest) | Host and meet-up name, first-name field, location permission card, address fallback, privacy note |
| 4 | Live room | Full-screen map with glowing avatar pins, status per person, host-only "Find meet-up spots" |
| 5 | Top 3 spots | Map with numbered markers, 3 ranked cards with fairness ring, per-person ETA and traffic dot, host-only "Choose this spot", then confirmation with "Leave by" and "Open in Maps" |

**States to design:** loading ("Finding the fairest spots..."), location denied, no spots found, room full.

### Motion and effects

- Pins drop in with a soft bounce and a pulsing glow ring in each person's color.
- A new joiner triggers a ripple from their pin; their avatar slides into the list.
- While searching: a radar sweep from the map center, with lines drawn from each person toward the midpoint.
- The 3 cards slide up one after another with spring easing.
- The fairness ring animates from 0 to its value while the number counts up.
- Route lines draw themselves when a card is selected; red traffic dots pulse faster.
- Confetti or a glowing checkmark when the host confirms.
- Frosted-glass bottom sheet and cards over the map; 200 to 300 ms screen transitions.
- Reduced-motion settings are respected.

### Visual style

Dark mode by default with a light option. Teal primary, warm orange accent for the fairness ring and main buttons, distinct color per participant, green, amber and red for traffic.

## Tech stack and architecture

The browser app talks to Supabase for the live room and to server routes for place search and scoring. Browser GPS supplies participant coordinates. MapLibre renders OpenStreetMap data, Overpass supplies candidates, Nominatim provides address geocoding, and OSRM or Valhalla provides estimated road routes.

```mermaid
flowchart LR
    B[Browser app<br/>Next.js, Tailwind,<br/>MapLibre, Framer Motion]
    S[Server API route<br/>Fairness scoring<br/>OpenStreetMap providers]
    D[(Supabase<br/>Postgres, Realtime,<br/>anonymous auth,<br/>24h auto-delete)]
    P[Overpass<br/>candidate places]
    G[Nominatim<br/>address geocoding]
    R[OSRM or Valhalla<br/>estimated road routes]
    B -- find spots --> S
    B <-- live room data --> D
    S <-- read and save --> D
    S --> P
    S --> G
    S --> R
```

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (React), TypeScript, Tailwind CSS, shadcn/ui | One codebase for a mobile-first web app with link previews |
| Animation | Framer Motion, canvas-confetti | Staggered cards, spring easing, counting score ring, confirmation burst |
| Map | MapLibre GL JS with OpenStreetMap tiles | Free interactive map; glowing pins and animated routes |
| Realtime and database | Supabase (Postgres, Realtime, anonymous auth) | Live pins, guests without signup, row-level security |
| Scoring | Next.js API route | Keeps provider calls and data aggregation server-side |
| Places and travel time | Overpass for candidates; OSRM or Valhalla for estimated road routes | Open place data and road-distance ETAs, with no live-traffic guarantee |
| Hosting | Vercel and Supabase hosted | HTTPS by default; free tiers to start |

**Data model (version 1)**

| Table | Main fields |
| --- | --- |
| rooms | id, name, host participant ID, invite token, status (open, searching, confirmed), chosen place, expires at |
| participants | id, room ID, first name, color, latitude, longitude, location source (gps, address, pin), joined at |
| results | room ID, rank, place ID, name, fairness score, per-person ETA and distance, traffic level |

## Edge cases, privacy and risks

| Case or risk | Handling |
| --- | --- |
| Many people open the same link | The link is reusable and points to the room; each device gets its own participant ID, saved in the browser, so a returning person is not added twice |
| Room is full (over 10) | Show "Room is full" |
| Someone joins after results are shown | P1: prompt the host to recalculate; in v1 results stay locked |
| Location denied or unavailable | Type an address or drop a pin on the map |
| One person's trip is much longer | Warning on the card; suggest another spot |
| No places found | Widen the search radius, then show a "no spots found" state |
| Privacy of live locations | Collect location only after the person taps Allow; keep a temporary browser-session copy for up to 30 minutes, share it only with rooms they create or join, and auto-delete room data after 24 hours or on confirmation |
| Unauthorized access to a room | Row-level security so only members of a room can read its data; unguessable link tokens |
| Public-provider reliability or limits | Use caching, conservative request rates, server-side endpoints, and an attributable, production-capable routing provider if public demo limits become unsuitable |
| Browser location needs HTTPS | Hosting on Vercel provides HTTPS; test on a phone through a secure tunnel |

## Metrics, milestones and open questions

### Success metrics

Targets are proposals to confirm before launch.

| Metric | What it shows | Proposed target |
| --- | --- | --- |
| Join-to-location rate | Guests who share location after opening the link | 80% or more |
| Rooms reaching a chosen spot | Rooms where the host confirms a spot | 60% or more |
| Time from link open to location shared | Join friction | Under 30 seconds |
| Results time | From "Find meet-up spots" to top 3 shown | Under 5 seconds |
| Fairness gap of chosen spot | Longest minus shortest ETA | Under 10 minutes |

### Milestones

1. **Design.** Build the 5 screens in Google Stitch, mobile and desktop, with motion intent.
2. **Prototype.** Next.js app with the map, live room and anonymous guests on Supabase.
3. **Fairness engine.** Places and Routes integration and the scoring function.
4. **Polish.** Animations, states, auto-delete job, budget alerts.
5. **Private beta.** Test with a few real groups, tune traffic thresholds.
6. **Version 2.** Travel modes, recalculation, voting, then a native app.

### Open questions

- [x] Map provider and data approach: MapLibre GL JS with OpenStreetMap, Overpass, Nominatim and OSRM/Valhalla; no paid provider in version 1.
- [ ] Which region and place types come first for beta?
- [ ] Should the host be able to pick "equal time" or "least total" in version 1?
- [ ] Is a meet-time field needed in version 1 or only "now"?
