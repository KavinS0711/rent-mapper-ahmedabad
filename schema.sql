-- Rent Map: pins table for Supabase

create table public.pins (
  id         bigint generated always as identity primary key,
  lat        numeric(8,3) not null check (lat between -90 and 90),
  lng        numeric(8,3) not null check (lng between -180 and 180),
  rent       integer      not null check (rent between 1000 and 1000000),
  bedrooms   smallint     not null check (bedrooms between 0 and 6),
  created_at timestamptz  not null default now()
);

alter table public.pins enable row level security;

revoke all on table public.pins from anon, authenticated;
grant select, insert on table public.pins to anon;

-- Policies live in policies.sql: run it after this file.
