create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  host_participant_id uuid,
  invite_token text not null unique,
  short_code text not null unique,
  status text not null default 'open'
    constraint rooms_status_check
    check (status in ('open', 'searching', 'results', 'confirmed', 'expired')),
  chosen_place jsonb,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  first_name text not null,
  color text not null,
  latitude double precision,
  longitude double precision,
  location_source text
    constraint participants_location_source_check
    check (location_source is null or location_source in ('gps', 'address', 'pin')),
  status text not null default 'joined'
    constraint participants_status_check
    check (status in ('joined', 'location_shared', 'waiting')),
  joined_at timestamptz not null default now()
);

create index if not exists participants_room_id_idx
  on public.participants(room_id);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  rank integer not null constraint results_rank_check check (rank between 1 and 3),
  place_id text,
  name text not null,
  address text,
  latitude double precision,
  longitude double precision,
  fairness_score integer not null constraint results_fairness_score_check check (fairness_score between 0 and 100),
  per_person jsonb not null default '[]'::jsonb,
  traffic_level text,
  created_at timestamptz not null default now(),
  unique(room_id, rank)
);

create index if not exists results_room_id_idx
  on public.results(room_id);

alter table public.rooms enable row level security;
alter table public.participants enable row level security;
alter table public.results enable row level security;
