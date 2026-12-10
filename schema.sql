-- Rent Map: pins table for Supabase

create table public.pins (
  id         bigint generated always as identity primary key,
  lat        numeric(8,3) not null check (lat between -90 and 90),
  lng        numeric(8,3) not null check (lng between -180 and 180),
  rent       integer      not null check (rent > 0 and rent < 10000000),
  bedrooms   smallint     not null check (bedrooms between 0 and 6),
  created_at timestamptz  not null default now()
);

alter table public.pins enable row level security;

revoke all on table public.pins from anon, authenticated;
grant select, insert on table public.pins to anon;

-- Anyone using the publishable key can read every pin.
create policy "anon can read pins"
  on public.pins
  for select
  to anon
  using (true);

-- Anyone using the publishable key can add a pin; the table's check constraints validate the values.
create policy "anon can add pins"
  on public.pins
  for insert
  to anon
  with check (true);
