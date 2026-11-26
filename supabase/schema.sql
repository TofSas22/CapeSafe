-- CapeSafe schema. Run in the Supabase SQL editor, then seed_incidents.sql and seed_area_baseline.sql.

create extension if not exists pgcrypto;

-- ---------- incidents: tourist reports ----------
create table if not exists public.incidents (
  id              uuid primary key default gen_random_uuid(),
  case_ref        text unique not null check (case_ref ~ '^CS-[A-Z0-9]{5}$'),
  created_at      timestamptz not null default now(),
  device_id       text not null,                       -- anonymous id, never a name or email
  area            text not null check (area in ('airport','cbd','lionshead','tafelberg','waterfront')),
  lat             double precision,
  lng             double precision,
  crime_type      text not null check (crime_type in ('Robbery','Theft','Assault','Scam','Hijacking','SOS')),
  method          text not null default 'other' check (method in
                    ('trail_mugging','airport_follow','atm_distraction','fake_police','smash_grab','car_breakin','pickpocket','other')),
  vehicle         text check (char_length(vehicle) <= 100),
  plate           text check (plate ~ '^[A-Z0-9]{0,20}$'),  -- uppercase, no spaces
  description     text check (char_length(description) <= 500),
  is_sos          boolean not null default false,
  status          text not null default 'logged' check (status in
                    ('logged','called_back','saps_case','investigating','arrest','resolved')),
  visitor_country text,
  flight_home     date,
  called_back_at  timestamptz,
  saps_case_no    text,
  lang            text check (lang in ('en','de','fr'))
);

create index if not exists incidents_created_idx on public.incidents (created_at desc);
create index if not exists incidents_cluster_idx on public.incidents (area, method, created_at desc);
create index if not exists incidents_device_idx on public.incidents (device_id);

-- ---------- area_baseline: REAL SAPS data (filled by seed_area_baseline.sql) ----------
create table if not exists public.area_baseline (
  station                     text primary key,
  code                        text,
  lat                         double precision,
  lng                         double precision,
  population                  integer,
  tourist_area                boolean,
  common_robbery              integer,
  armed_robbery               integer,
  theft_from_vehicle          integer,
  carjacking                  integer,
  other_theft                 integer,
  contact_crime               integer,
  serious_crime_17            integer,
  tourist_relevant_total      integer,
  prev_tourist_relevant_total integer,
  change_pct                  numeric,
  rank_in_cape_town           integer
);

-- ---------- row-level security (hackathon level) ----------
-- NOTE: a real deployment restricts SELECT to authenticated Cape Town Tourism staff
-- (and lets a tourist read only their own cases). Open select is for the demo only.
alter table public.incidents enable row level security;
alter table public.area_baseline enable row level security;

drop policy if exists "anon can report" on public.incidents;
create policy "anon can report" on public.incidents
  for insert to anon with check (status = 'logged' and called_back_at is null and saps_case_no is null);

drop policy if exists "anon can read incidents" on public.incidents;
create policy "anon can read incidents" on public.incidents
  for select to anon using (true);

drop policy if exists "anon can read baseline" on public.area_baseline;
create policy "anon can read baseline" on public.area_baseline
  for select to anon using (true);
-- No update or delete policies: anon cannot change or remove anything. area_baseline is read-only.

-- Explicit table privileges (newer Supabase projects don't grant these by default).
revoke all on public.incidents, public.area_baseline from anon;
grant select, insert on public.incidents to anon;
grant select on public.area_baseline to anon;

-- ---------- realtime: the dashboard listens for inserts ----------
do $$ begin
  alter publication supabase_realtime add table public.incidents;
exception when duplicate_object then null; end $$;
