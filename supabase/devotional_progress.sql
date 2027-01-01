-- Daily Devotional: shared reading progress.
--
-- This runs in a Supabase project that another app also uses. It only adds objects
-- whose names start with "devotional_" and changes nothing that belongs to that app.
-- Safe to run again. On purpose, it is not recorded in that app's migration history.
--
-- The app is public and has no accounts. A reader is a name: whoever enters the same
-- name on another device continues as that reader, with the same ticks. So a name is
-- easy to use and no secret, and nothing private belongs in these tables.
--
-- Every reader is in a group, at first alone. The code of a group is only inside the
-- link of an invitation. The tables themselves are closed to everyone, and the app
-- only calls the functions below.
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

-- One name is one reader. Before January 2027, a name could be in several groups; those
-- readers become one, and the newest change to each tick wins.
do $$
declare
  v_name text;
  v_keep uuid;
  v_rest uuid[];
begin
  for v_name in select lower(r.name) from public.devotional_readers r group by 1 having count(*) > 1 loop
    select r.id into v_keep from public.devotional_readers r where lower(r.name) = v_name
      order by (select count(*) from public.devotional_readers o where o.group_code = r.group_code) desc,
               (select count(*) from public.devotional_ticks t where t.reader_id = r.id) desc, r.created_at
      limit 1;
    select array_agg(r.id) into v_rest from public.devotional_readers r where lower(r.name) = v_name and r.id <> v_keep;

    insert into public.devotional_ticks as t (reader_id, day, reading, done, changed_at)
    select distinct on (o.day, o.reading) v_keep, o.day, o.reading, o.done, o.changed_at
    from public.devotional_ticks o where o.reader_id = any (v_rest)
    order by o.day, o.reading, o.changed_at desc
    on conflict (reader_id, day, reading) do update
      set done = excluded.done, changed_at = excluded.changed_at, synced_at = clock_timestamp()
      where t.changed_at < excluded.changed_at;

    if to_regclass('public.devotional_visitors') is not null then
      update public.devotional_visitors set reader_id = v_keep where reader_id = any (v_rest);
    end if;

    with gone as (delete from public.devotional_readers r where r.id = any (v_rest) returning r.group_code)
    delete from public.devotional_groups g using gone
      where g.code = gone.group_code
        and not exists (select 1 from public.devotional_readers r where r.group_code = g.code and r.id <> all (v_rest));
  end loop;
end;
$$;

drop index if exists public.devotional_readers_group_name;
create unique index if not exists devotional_readers_name on public.devotional_readers (lower(name));
create index if not exists devotional_readers_group on public.devotional_readers (group_code);

-- A new group for one reader
create or replace function public.devotional_new_group()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(left(replace(gen_random_uuid()::text, '-', ''), 12));
begin
  -- Anyone can enter a name, so keep a flood from filling the database.
  if (select count(*) from public.devotional_groups where created_at > now() - interval '1 day') >= 100
     or (select count(*) from public.devotional_groups) >= 3000 then
    raise exception 'Too many new readers right now. Please try again tomorrow.';
  end if;
  insert into public.devotional_groups (code) values (v_code);
  return v_code;
end;
$$;

-- Enter a name, and with the code of an invitation also its group.
-- If somebody already reads with this name, the app first asks whether that is the same person.
create or replace function public.devotional_enter(p_name text, p_is_me boolean default false, p_code text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name   text := btrim(regexp_replace(normalize(coalesce(p_name, '')), '\s+', ' ', 'g'));
  v_code   text := nullif(upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g')), '');
  v_reader public.devotional_readers;
begin
  if char_length(v_name) not between 1 and 30 then
    raise exception 'Please enter a name of up to 30 letters.';
  end if;
  -- Two devices that enter a new name at the same moment are still one reader.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('devotional ' || lower(v_name)));

  if v_code is not null then
    perform 1 from public.devotional_groups g where g.code = v_code for update;
    if not found then
      raise exception 'This invitation no longer works. Ask for a new one.';
    end if;
  end if;

  select * into v_reader from public.devotional_readers r where lower(r.name) = lower(v_name);
  if v_reader.id is not null and not coalesce(p_is_me, false) then
    return jsonb_build_object('taken', true, 'name', v_reader.name);
  end if;

  if v_code is not null and v_code is distinct from v_reader.group_code
     and (select count(*) from public.devotional_readers r where r.group_code = v_code) >= 8 then
    raise exception 'This reading group is full.';
  end if;

  if v_reader.id is null then
    insert into public.devotional_readers (group_code, name)
      values (coalesce(v_code, public.devotional_new_group()), v_name)
      returning * into v_reader;
  elsif v_code <> v_reader.group_code then
    update public.devotional_readers r set group_code = v_code where r.id = v_reader.id;
    delete from public.devotional_groups g where g.code = v_reader.group_code
      and not exists (select 1 from public.devotional_readers r where r.group_code = g.code);
    v_reader.group_code := v_code;
  end if;

  return jsonb_build_object('code', v_reader.group_code, 'reader_id', v_reader.id, 'name', v_reader.name);
end;
$$;

-- Leave the group and go on alone, with the same name and ticks.
create or replace function public.devotional_read_alone(p_code text, p_reader uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := p_code;
begin
  perform 1 from public.devotional_readers r where r.id = p_reader and r.group_code = p_code for update;
  if not found then
    raise exception 'This phone is no longer in the reading group.';
  end if;
  if exists (select 1 from public.devotional_readers r where r.group_code = p_code and r.id <> p_reader) then
    v_code := public.devotional_new_group();
    update public.devotional_readers r set group_code = v_code where r.id = p_reader;
  end if;
  return jsonb_build_object('code', v_code, 'reader_id', p_reader);
end;
$$;

-- For a version of the app from before January 2027 that is still open somewhere
create or replace function public.devotional_start(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_answer jsonb := public.devotional_enter(p_name);
begin
  if v_answer ? 'taken' then
    raise exception 'Somebody already reads with that name. Close the app and open it again, then enter your name.';
  end if;
  return v_answer;
end;
$$;

create or replace function public.devotional_join(p_code text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(p_code, '') !~ '[0-9A-Fa-f]' then
    raise exception 'No reading group has that code.';
  end if;
  return public.devotional_enter(p_name, true, p_code);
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

revoke all on function public.devotional_new_group() from public, anon, authenticated;
revoke all on function public.devotional_enter(text, boolean, text) from public;
revoke all on function public.devotional_read_alone(text, uuid) from public;
revoke all on function public.devotional_start(text) from public;
revoke all on function public.devotional_join(text, text) from public;
revoke all on function public.devotional_sync(text, uuid, jsonb, timestamptz) from public;
grant execute on function public.devotional_enter(text, boolean, text) to anon, authenticated;
grant execute on function public.devotional_read_alone(text, uuid) to anon, authenticated;
grant execute on function public.devotional_start(text) to anon, authenticated;
grant execute on function public.devotional_join(text, text) to anon, authenticated;
grant execute on function public.devotional_sync(text, uuid, jsonb, timestamptz) to anon, authenticated;

notify pgrst, 'reload schema';
