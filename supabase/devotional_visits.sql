-- Daily Devotional: visits, and the page where an admin reads them.
--
-- Run devotional_progress.sql first. Like that file, this one only adds objects whose
-- names start with "devotional_", changes nothing of the other app in this project,
-- and is safe to run again.
--
-- What is kept: a random number for each device, the kind of device, what it opened and
-- for how long, and the name its reader entered. No IP address, no email and no exact
-- location. A reader can switch it off in the settings of the app.
--
-- A name is no secret, so it does not open the page of the admin. That page knows the
-- devices of the admin, and one of them lets in the next with a tap. The first device,
-- or one that is all alone, comes in with an email to the account of an admin.
--
-- Add an admin (somebody who already has an account in this project):
--   insert into public.devotional_admins (user_id, note)
--   select id, 'owner' from auth.users where email = 'name@example.com';
--
-- Forget somebody:
--   delete from public.devotional_visitors where id = '…';
--
-- Forget everything older than a year:
--   delete from public.devotional_visits where started_at < now() - interval '1 year';

create table if not exists public.devotional_admins (
  user_id  uuid primary key, -- the id in auth.users
  note     text,
  added_at timestamptz not null default now()
);

-- The devices that can open the page of the admin, and those that ask for it
create table if not exists public.devotional_admin_devices (
  id         uuid primary key default gen_random_uuid(),
  key_hash   text not null unique, -- the device keeps the key itself
  number     int  not null, -- shows on both screens, so that the admin lets in the right device
  name       text not null default '',
  device     text not null default '',
  browser    text not null default '',
  asked_at   timestamptz not null default now(),
  allowed_at timestamptz
);

-- One browser on one device
create table if not exists public.devotional_visitors (
  id         uuid primary key,
  reader_id  uuid references public.devotional_readers (id) on delete set null,
  device     text not null default '', -- iPhone, Android phone, Windows computer
  browser    text not null default '',
  language   text not null default '',
  zone       text not null default '', -- time zone of the device, such as Asia/Manila
  theme      text not null default '',
  voice      text not null default '',
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);

create index if not exists devotional_visitors_reader on public.devotional_visitors (reader_id);

create table if not exists public.devotional_visits (
  id         uuid primary key,
  visitor_id uuid not null references public.devotional_visitors (id) on delete cascade,
  started_at timestamptz not null,
  last_at    timestamptz not null,
  seconds    int  not null default 0, -- with the app in view, or listening
  came_from  text not null default '' -- the site with the link, if any
);

create index if not exists devotional_visits_visitor on public.devotional_visits (visitor_id, started_at desc);
create index if not exists devotional_visits_started on public.devotional_visits (started_at desc);

-- What happened in a visit. Opening the same chapter twice in one visit is one row.
create table if not exists public.devotional_activity (
  visit_id uuid not null references public.devotional_visits (id) on delete cascade,
  kind     text not null check (kind in ('today', 'journey', 'read', 'listen', 'notes', 'tick')),
  item     text not null default '' check (item ~ '^(([1-3] )?[A-Za-z ]{3,20}( [0-9]{1,3}(:[0-9]{1,3}-[0-9]{1,3})?)?)?$'),
  at       timestamptz not null,
  seconds  int not null default 0,
  primary key (visit_id, kind, item)
);

-- No policies and no grants: only the functions below can reach these tables.
alter table public.devotional_admins   enable row level security;
alter table public.devotional_admin_devices enable row level security;
alter table public.devotional_visitors enable row level security;
alter table public.devotional_visits   enable row level security;
alter table public.devotional_activity enable row level security;
revoke all on public.devotional_admins, public.devotional_admin_devices, public.devotional_visitors, public.devotional_visits, public.devotional_activity
  from public, anon, authenticated;

-- ---- Recording ---------------------------------------------------------------------

-- The app sends a visit again and again with its totals so far, so a lost or repeated
-- message does no harm. Anyone can call this, so it takes nothing on trust.
create or replace function public.devotional_record(p_visitor jsonb, p_visit jsonb, p_activity jsonb default '[]'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visitor uuid := (p_visitor ->> 'id')::uuid;
  v_visit   uuid := (p_visit ->> 'id')::uuid;
  v_start   timestamptz := (p_visit ->> 'start')::timestamptz;
  v_last    timestamptz := (p_visit ->> 'last')::timestamptz;
  v_reader  uuid;
begin
  if v_visitor is null or v_visit is null or v_start is null or v_last is null
     or jsonb_typeof(p_activity) is distinct from 'array' or jsonb_array_length(p_activity) > 100 then
    raise exception 'This is not a visit.';
  end if;

  -- The clock of a device can be wrong, and a visit from a week ago is too late.
  v_last  := least(v_last, now());
  v_start := least(v_start, v_last);
  if v_last < now() - interval '7 days' or v_last - v_start > interval '1 day' then
    return;
  end if;

  -- Another app shares this database and its free storage, so visits may never fill it.
  if pg_catalog.pg_total_relation_size('public.devotional_visitors')
     + pg_catalog.pg_total_relation_size('public.devotional_visits')
     + pg_catalog.pg_total_relation_size('public.devotional_activity') > 60 * 1024 * 1024 then
    return;
  end if;
  if not exists (select 1 from public.devotional_visitors v where v.id = v_visitor)
     and (select count(*) from public.devotional_visitors v where v.first_seen > now() - interval '1 day') >= 500 then
    return;
  end if;
  if not exists (select 1 from public.devotional_visits s where s.id = v_visit)
     and (select count(*) from public.devotional_visits s where s.visitor_id = v_visitor and s.started_at > now() - interval '1 day') >= 100 then
    return;
  end if;

  -- The reader of a name, with the code of the group as the app got it
  select r.id into v_reader from public.devotional_readers r
    where r.id = (p_visitor ->> 'reader')::uuid and r.group_code = p_visitor ->> 'code';

  insert into public.devotional_visitors as v (id, reader_id, device, browser, language, zone, theme, voice, first_seen, last_seen)
  values (
    v_visitor, v_reader,
    left(coalesce(p_visitor ->> 'device', ''), 40), left(coalesce(p_visitor ->> 'browser', ''), 40),
    left(coalesce(p_visitor ->> 'language', ''), 20), left(coalesce(p_visitor ->> 'zone', ''), 60),
    left(coalesce(p_visitor ->> 'theme', ''), 20), left(coalesce(p_visitor ->> 'voice', ''), 40),
    v_start, v_last
  )
  on conflict (id) do update set
    reader_id = coalesce(excluded.reader_id, v.reader_id), -- who stops sharing keeps the name of the earlier visits
    device = excluded.device, browser = excluded.browser, language = excluded.language, zone = excluded.zone,
    theme = excluded.theme, voice = excluded.voice,
    last_seen = greatest(v.last_seen, excluded.last_seen);

  insert into public.devotional_visits as s (id, visitor_id, started_at, last_at, seconds, came_from)
  values (
    v_visit, v_visitor, v_start, v_last,
    greatest(0, least(coalesce((p_visit ->> 'seconds')::int, 0), extract(epoch from v_last - v_start)::int + 60)),
    left(coalesce(p_visit ->> 'from', ''), 100)
  )
  on conflict (id) do update set
    last_at = greatest(s.last_at, excluded.last_at),
    seconds = greatest(s.seconds, excluded.seconds)
    where s.visitor_id = excluded.visitor_id;
  if not found then
    raise exception 'This visit belongs to another device.';
  end if;

  insert into public.devotional_activity as a (visit_id, kind, item, at, seconds)
  select distinct on (x.kind, coalesce(x.item, ''))
         v_visit, x.kind, coalesce(x.item, ''), least(greatest(x.at, v_start), v_last), greatest(0, least(coalesce(x.seconds, 0), 86400))
  from jsonb_to_recordset(p_activity) as x (kind text, item text, at timestamptz, seconds int)
  order by x.kind, coalesce(x.item, ''), x.seconds desc
  on conflict (visit_id, kind, item) do update set seconds = greatest(a.seconds, excluded.seconds);

  if (select count(*) from public.devotional_activity a where a.visit_id = v_visit) > 1000 then
    raise exception 'This visit is too long.';
  end if;
end;
$$;

-- ---- Reading, for admins only --------------------------------------------------------

-- These had fewer parameters before January 2027
drop function if exists public.devotional_admin_overview(timestamptz, text);
drop function if exists public.devotional_admin_person(uuid, timestamptz);
drop function if exists public.devotional_check_admin();

create or replace function public.devotional_key_hash(p_key uuid)
returns text
language sql
immutable
set search_path = ''
as $$ select encode(sha256(convert_to(p_key::text, 'UTF8')), 'hex') $$;

create or replace function public.devotional_check_admin(p_key uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.devotional_admin_devices d where d.key_hash = public.devotional_key_hash(p_key) and d.allowed_at is not null)
     and not exists (select 1 from public.devotional_admins a where a.user_id = (select auth.uid())) then
    raise exception 'This page is only for the devices of the admin.';
  end if;
end;
$$;

-- A device asks to open the page, or looks whether it may by now (p_ask false).
-- With the account of an admin, it comes in at once.
create or replace function public.devotional_admin_enter(
  p_key uuid, p_ask boolean default true, p_name text default '', p_device text default '', p_browser text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean := exists (select 1 from public.devotional_admins a where a.user_id = (select auth.uid()));
  v_device   public.devotional_admin_devices;
begin
  if p_key is null then
    raise exception 'This device has no key.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('devotional admin'));
  delete from public.devotional_admin_devices d where d.allowed_at is null and d.asked_at < now() - interval '15 minutes';

  select * into v_device from public.devotional_admin_devices d where d.key_hash = public.devotional_key_hash(p_key);
  if v_device.id is null and p_ask then
    -- Anyone can ask, so the list stays short.
    if not v_is_admin and (select count(*) from public.devotional_admin_devices d where d.allowed_at is null) >= 10 then
      raise exception 'Too many devices are asking right now. Please try again in 15 minutes.';
    end if;
    insert into public.devotional_admin_devices (key_hash, number, name, device, browser)
    values (
      public.devotional_key_hash(p_key),
      (select n from generate_series(10, 99) n
        where n not in (select d.number from public.devotional_admin_devices d where d.allowed_at is null) order by random() limit 1),
      left(coalesce(p_name, ''), 30), left(coalesce(p_device, ''), 40), left(coalesce(p_browser, ''), 40)
    )
    returning * into v_device;
  end if;
  if v_is_admin and v_device.allowed_at is null then
    update public.devotional_admin_devices d set allowed_at = now() where d.id = v_device.id returning * into v_device;
  end if;

  return jsonb_build_object('id', v_device.id, 'number', v_device.number, 'allowed', v_device.allowed_at is not null);
end;
$$;

-- The devices that ask, and those that can open the page
create or replace function public.devotional_admin_devices_list(p_key uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.devotional_check_admin(p_key);
  return (
    select jsonb_build_object(
      'asking', coalesce(jsonb_agg(x.row order by x.asked_at) filter (where x.allowed_at is null and x.asked_at > now() - interval '15 minutes'), '[]'::jsonb),
      'allowed', coalesce(jsonb_agg(x.row order by x.allowed_at) filter (where x.allowed_at is not null), '[]'::jsonb))
    from (
      select d.asked_at, d.allowed_at, to_jsonb(d) - 'key_hash' as row from public.devotional_admin_devices d
    ) x
  );
end;
$$;

-- Let a device in, or turn it away. The second also removes a device that was let in.
create or replace function public.devotional_admin_decide(p_key uuid, p_device uuid, p_allow boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.devotional_check_admin(p_key);
  if p_allow then
    update public.devotional_admin_devices d set allowed_at = now()
      where d.id = p_device and d.allowed_at is null and d.asked_at > now() - interval '15 minutes';
    if not found then
      raise exception 'That device no longer asks. Ask again on that device.';
    end if;
  else
    delete from public.devotional_admin_devices d where d.id = p_device;
  end if;
  return case when exists (select 1 from public.devotional_admin_devices d where d.key_hash = public.devotional_key_hash(p_key))
    then public.devotional_admin_devices_list(p_key) end; -- a device can remove itself
end;
$$;

-- Everything on the admin page, except the visits of one person.
-- A person is a reader with a name, on any number of devices, or else one device.
create or replace function public.devotional_admin_overview(p_from timestamptz, p_zone text default 'UTC', p_key uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.devotional_check_admin(p_key);

  return (
    with visits as materialized (
      select s.id, s.started_at, s.last_at, s.seconds, s.came_from, s.visitor_id, v.device, v.browser, v.language, v.zone, v.theme, v.voice,
             coalesce(v.reader_id, v.id) as person
      from public.devotional_visits s
      join public.devotional_visitors v on v.id = s.visitor_id
      where s.started_at >= coalesce(p_from, '-infinity'::timestamptz)
    ), activity as materialized (
      select a.kind, a.item, a.seconds, a.at, s.person
      from public.devotional_activity a
      join visits s on s.id = a.visit_id
    ), chapters as (
      select a.item,
             count(distinct a.person) as people,
             coalesce(sum(a.seconds) filter (where a.kind = 'read'), 0) as read,
             coalesce(sum(a.seconds) filter (where a.kind = 'listen'), 0) as heard,
             max(a.at) as last_at
      from activity a where a.kind in ('read', 'listen') group by a.item
    ), did as (
      select a.person,
             count(distinct a.item) filter (where a.kind in ('read', 'listen')) as chapters,
             count(*) filter (where a.kind = 'tick') as ticks,
             coalesce(sum(a.seconds) filter (where a.kind = 'listen'), 0) as heard
      from activity a group by a.person
    )
    select jsonb_build_object(
      'since', (select min(s.started_at) from public.devotional_visits s),
      'totals', (
        select jsonb_build_object(
          'people', count(distinct s.person), 'visits', count(*), 'seconds', coalesce(sum(s.seconds), 0),
          'chapters', (select count(*) from chapters),
          'heard', (select coalesce(sum(a.seconds), 0) from activity a where a.kind = 'listen'))
        from visits s
      ),
      'days', coalesce((
        select jsonb_agg(to_jsonb(d) order by d.day) from (
          select (s.started_at at time zone p_zone)::date as day, count(*) as visits, count(distinct s.person) as people, sum(s.seconds) as seconds
          from visits s group by 1
        ) d
      ), '[]'::jsonb),
      'hours', coalesce((
        select jsonb_object_agg(h.hour, h.visits) from (
          select extract(hour from s.started_at at time zone p_zone)::int as hour, count(*) as visits from visits s group by 1
        ) h
      ), '{}'::jsonb),
      'people', coalesce((
        select jsonb_agg(to_jsonb(p) order by p.last_at desc) from (
          select s.person as id, r.name,
                 array_agg(distinct s.device || ', ' || s.browser) as devices,
                 (array_agg(s.language order by s.started_at desc))[1] as language,
                 (array_agg(s.zone order by s.started_at desc))[1] as zone,
                 (select min(v.first_seen) from public.devotional_visitors v where v.id = s.person or v.reader_id = s.person) as first_at,
                 max(s.last_at) as last_at, count(*) as visits, sum(s.seconds) as seconds,
                 coalesce(d.chapters, 0) as chapters, coalesce(d.ticks, 0) as ticks, coalesce(d.heard, 0) as heard
          from visits s
          left join public.devotional_readers r on r.id = s.person
          left join did d on d.person = s.person
          group by s.person, r.name, d.chapters, d.ticks, d.heard
          order by max(s.last_at) desc limit 200
        ) p
      ), '[]'::jsonb),
      'chapters', coalesce((
        select jsonb_agg(to_jsonb(c)) from (
          select * from chapters c order by c.read + c.heard desc, c.people desc, c.item limit 10
        ) c
      ), '[]'::jsonb),
      'notes', coalesce((
        select jsonb_agg(to_jsonb(n)) from (
          select a.item, count(distinct a.person) as people, sum(a.seconds) as seconds
          from activity a where a.kind = 'notes' group by a.item order by 2 desc, 3 desc, 1 limit 10
        ) n
      ), '[]'::jsonb),
      'devices', coalesce((
        select jsonb_agg(to_jsonb(d)) from (
          select s.device, s.browser, count(*) as visits from visits s group by 1, 2 order by 3 desc, 1, 2 limit 12
        ) d
      ), '[]'::jsonb),
      'themes', coalesce((
        select jsonb_agg(to_jsonb(t)) from (
          select s.theme as name, count(distinct s.visitor_id) as devices from visits s group by 1 order by 2 desc, 1 limit 10
        ) t
      ), '[]'::jsonb),
      'voices', coalesce((
        select jsonb_agg(to_jsonb(o)) from (
          select s.voice as name, count(distinct s.visitor_id) as devices from visits s group by 1 order by 2 desc, 1 limit 10
        ) o
      ), '[]'::jsonb),
      'sites', coalesce((
        select jsonb_agg(to_jsonb(f)) from (
          select s.came_from as site, count(*) as visits from visits s where s.came_from <> '' group by 1 order by 2 desc, 1 limit 10
        ) f
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- The visits of one person with what happened in each, newest first
create or replace function public.devotional_admin_person(p_person uuid, p_before timestamptz default null, p_key uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.devotional_check_admin(p_key);

  return coalesce((
    select jsonb_agg(to_jsonb(s) order by s.started_at desc) from (
      select s.id, s.started_at, s.last_at, s.seconds, s.came_from, v.device, v.browser,
             coalesce((
               select jsonb_agg(jsonb_build_object('kind', a.kind, 'item', a.item, 'at', a.at, 'seconds', a.seconds) order by a.at, a.kind)
               from public.devotional_activity a where a.visit_id = s.id
             ), '[]'::jsonb) as activity
      from public.devotional_visits s
      join public.devotional_visitors v on v.id = s.visitor_id
      where coalesce(v.reader_id, v.id) = p_person and s.started_at < coalesce(p_before, 'infinity'::timestamptz)
      order by s.started_at desc
      limit 20
    ) s
  ), '[]'::jsonb);
end;
$$;

-- Supabase lets everyone call a new function, so close them first.
revoke all on function public.devotional_record(jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.devotional_key_hash(uuid) from public, anon, authenticated;
revoke all on function public.devotional_check_admin(uuid) from public, anon, authenticated;
revoke all on function public.devotional_admin_enter(uuid, boolean, text, text, text) from public;
revoke all on function public.devotional_admin_devices_list(uuid) from public;
revoke all on function public.devotional_admin_decide(uuid, uuid, boolean) from public;
revoke all on function public.devotional_admin_overview(timestamptz, text, uuid) from public;
revoke all on function public.devotional_admin_person(uuid, timestamptz, uuid) from public;
grant execute on function public.devotional_record(jsonb, jsonb, jsonb) to anon, authenticated;
grant execute on function public.devotional_admin_enter(uuid, boolean, text, text, text) to anon, authenticated;
grant execute on function public.devotional_admin_devices_list(uuid) to anon, authenticated;
grant execute on function public.devotional_admin_decide(uuid, uuid, boolean) to anon, authenticated;
grant execute on function public.devotional_admin_overview(timestamptz, text, uuid) to anon, authenticated;
grant execute on function public.devotional_admin_person(uuid, timestamptz, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
