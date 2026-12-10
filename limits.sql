-- Rate limit: at most 3 pins per hour per visitor.
-- Run after schema.sql. Safe to run again.

-- A schema the Supabase API doesn't expose (it only serves the schemas listed
-- in Settings > API > Exposed schemas), with every API role locked out as well.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Secret salt, generated once inside the database and never sent anywhere.
create table if not exists private.settings (
  name  text primary key,
  value text not null
);
insert into private.settings (name, value)
values ('ip_salt', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (name) do nothing;

-- One row per saved pin: who (salted hash only) and when.
create table if not exists private.pin_submissions (
  ip_hash    text        not null,
  created_at timestamptz not null default now()
);
create index if not exists pin_submissions_hash_time on private.pin_submissions (ip_hash, created_at);
create index if not exists pin_submissions_time on private.pin_submissions (created_at);

revoke all on table private.settings, private.pin_submissions from public, anon, authenticated;

create or replace function private.limit_pin_inserts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  ip      text;
  visitor text;
  recent  integer;
begin
  -- No request headers means this insert didn't come through the API
  -- (e.g. the Supabase SQL editor), so it isn't limited.
  if headers is null then
    return new;
  end if;

  -- First address in x-forwarded-for; visitors without one share a single bucket.
  ip := coalesce(nullif(trim(split_part(headers->>'x-forwarded-for', ',', 1)), ''), 'unknown');

  select encode(sha256(convert_to(s.value || ip, 'UTF8')), 'hex')
    into visitor
    from private.settings s
   where s.name = 'ip_salt';

  -- Serialize inserts from the same visitor so parallel requests can't slip past the count.
  perform pg_advisory_xact_lock(hashtextextended(visitor, 0));

  delete from private.pin_submissions
   where created_at < now() - interval '1 day';

  select count(*)
    into recent
    from private.pin_submissions p
   where p.ip_hash = visitor
     and p.created_at > now() - interval '1 hour';

  if recent >= 3 then
    raise exception 'Too many pins, try again later';
  end if;

  insert into private.pin_submissions (ip_hash) values (visitor);
  return new;
end;
$$;

revoke all on function private.limit_pin_inserts() from public, anon, authenticated;

drop trigger if exists limit_pin_inserts on public.pins;
create trigger limit_pin_inserts
  before insert on public.pins
  for each row
  execute function private.limit_pin_inserts();
