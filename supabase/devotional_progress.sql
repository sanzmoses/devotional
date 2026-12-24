-- Daily Devotional: shared reading progress.
--
-- This runs in a Supabase project that another app also uses. It only adds objects
-- whose names start with "devotional_" and changes nothing that belongs to that app.
-- Safe to run again. On purpose, it is not recorded in that app's migration history.
--
-- The app is public and has no accounts. A phone keeps its own ticks; to share them,
-- one reader starts a group and the others join with its 12-character code. Knowing
-- the code is what gives access, so the tables themselves are closed to everyone and
-- the app only calls the functions below.
--
-- To delete a group with its readers and ticks:
--   delete from public.devotional_groups where code = 'ABCDEF123456';

create table if not exists public.devotional_groups (
  code       text primary key check (code ~ '^[0-9A-F]{12}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.devotional_readers (
  id         uuid primary key default gen_random_uuid(),
  group_code text not null references public.devotional_groups (code) on delete cascade,
  name       text not null check (name = btrim(name) and char_length(name) between 1 and 30),
  created_at timestamptz not null default now()
);

create unique index if not exists devotional_readers_group_name
  on public.devotional_readers (group_code, lower(name));

create table if not exists public.devotional_ticks (
  reader_id  uuid not null references public.devotional_readers (id) on delete cascade,
  day        date not null check (day between date '2026-01-01' and date '2030-12-31'),
  reading    text not null check (reading ~ '^([1-3] )?[A-Za-z ]{3,20} [0-9]{1,3}(:[0-9]{1,3}-[0-9]{1,3})?$'),
  done       boolean not null,
  changed_at timestamptz not null,                            -- when it was ticked on the phone
  synced_at  timestamptz not null default clock_timestamp(),  -- when it reached the server
  primary key (reader_id, day, reading)
);

-- No policies and no grants: only the functions below can reach these tables.
alter table public.devotional_groups  enable row level security;
alter table public.devotional_readers enable row level security;
alter table public.devotional_ticks   enable row level security;
revoke all on public.devotional_groups, public.devotional_readers, public.devotional_ticks
  from public, anon, authenticated;

-- Start a group and become its first reader.
create or replace function public.devotional_start(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code   text;
  v_reader uuid;
begin
  -- Anyone can call this, so keep a flood from filling the database.
  if (select count(*) from public.devotional_groups where created_at > now() - interval '1 day') >= 100
     or (select count(*) from public.devotional_groups) >= 3000 then
    raise exception 'Too many new groups right now. Please try again tomorrow.';
  end if;

  v_code := upper(left(replace(gen_random_uuid()::text, '-', ''), 12));
  insert into public.devotional_groups (code) values (v_code);
  insert into public.devotional_readers (group_code, name)
    values (v_code, btrim(coalesce(p_name, '')))
    returning id into v_reader;

  return jsonb_build_object('code', v_code, 'reader_id', v_reader);
end;
$$;

-- Join a group. Using a name that is already in the group continues as that reader,
-- which is how someone moves to a new phone.
create or replace function public.devotional_join(p_code text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code   text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
  v_name   text := btrim(coalesce(p_name, ''));
  v_reader uuid;
begin
  perform 1 from public.devotional_groups g where g.code = v_code for update;
  if not found then
    raise exception 'No reading group has that code.';
  end if;

  select r.id into v_reader from public.devotional_readers r
    where r.group_code = v_code and lower(r.name) = lower(v_name);

  if v_reader is null then
    if (select count(*) from public.devotional_readers r where r.group_code = v_code) >= 8 then
      raise exception 'This reading group is full.';
    end if;
    insert into public.devotional_readers (group_code, name) values (v_code, v_name)
      returning id into v_reader;
  end if;

  return jsonb_build_object('code', v_code, 'reader_id', v_reader);
end;
$$;

-- Send this reader's changes and get everyone's ticks that changed since p_since.
-- The newest change to a tick wins, so two phones can be offline and still agree.
create or replace function public.devotional_sync(
  p_code    text,
  p_reader  uuid,
  p_changes jsonb default '[]'::jsonb,
  p_since   timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.devotional_readers r where r.id = p_reader and r.group_code = p_code) then
    raise exception 'This phone is no longer in the reading group.';
  end if;
  if jsonb_typeof(p_changes) is distinct from 'array' or jsonb_array_length(p_changes) > 500 then
    raise exception 'Too many changes at once.';
  end if;
  -- Another app shares this database and its free storage, so ticks may never fill it.
  if jsonb_array_length(p_changes) > 0
     and pg_catalog.pg_total_relation_size('public.devotional_ticks') > 100 * 1024 * 1024 then
    raise exception 'Shared progress is full. Ticks are still saved on this phone.';
  end if;

  insert into public.devotional_ticks as t (reader_id, day, reading, done, changed_at)
  select distinct on (c.day, c.reading)
         p_reader, c.day, c.reading, c.done, least(c.at, now())
  from jsonb_to_recordset(p_changes) as c (day date, reading text, done boolean, at timestamptz)
  order by c.day, c.reading, c.at desc
  on conflict (reader_id, day, reading) do update
    set done = excluded.done, changed_at = excluded.changed_at, synced_at = clock_timestamp()
    where t.changed_at < excluded.changed_at;

  if (select count(*) from public.devotional_ticks t where t.reader_id = p_reader) > 6000 then
    raise exception 'This reader has too many ticks.';
  end if;

  return jsonb_build_object(
    -- A little overlap, so a change saved at the same moment is not missed next time.
    'now', now() - interval '30 seconds',
    'readers', (
      select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name) order by r.created_at)
      from public.devotional_readers r where r.group_code = p_code
    ),
    'ticks', coalesce((
      select jsonb_agg(jsonb_build_object('reader', t.reader_id, 'day', t.day, 'reading', t.reading, 'done', t.done, 'at', t.changed_at))
      from public.devotional_ticks t
      join public.devotional_readers r on r.id = t.reader_id
      where r.group_code = p_code and t.synced_at > coalesce(p_since, '-infinity'::timestamptz)
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.devotional_start(text) from public;
revoke all on function public.devotional_join(text, text) from public;
revoke all on function public.devotional_sync(text, uuid, jsonb, timestamptz) from public;
grant execute on function public.devotional_start(text) to anon, authenticated;
grant execute on function public.devotional_join(text, text) to anon, authenticated;
grant execute on function public.devotional_sync(text, uuid, jsonb, timestamptz) to anon, authenticated;
