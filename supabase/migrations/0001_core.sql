-- NR Management — core schema v1 (spec v1, approved Dec 14 2026)
-- Run in Supabase: SQL Editor → paste → Run. Safe to read top to bottom.

create extension if not exists "pgcrypto";

-- ───────────────────────── Enums ─────────────────────────
create type user_role       as enum ('office', 'singer');
create type gig_status      as enum ('inquiry', 'hold', 'confirmed', 'done', 'settled', 'cancelled');
create type gig_length      as enum ('full', 'chuppah_only', 'guest', 'long_day', 'custom');
create type contact_kind    as enum ('client', 'agent', 'band', 'one_man_band', 'choir', 'musician', 'sound', 'planner', 'organization', 'other');
create type lead_source     as enum ('agent', 'referral', 'instagram', 'repeat', 'singer', 'other');
create type travel_kind     as enum ('local', 'domestic', 'overseas');
create type music_role      as enum ('lead', 'addon', 'choir');
create type booked_by       as enum ('management', 'singer', 'client', 'recommended');
create type pay_method      as enum ('zelle', 'paypal', 'card', 'cash', 'check', 'other');
create type money_holder    as enum ('singer', 'nr', 'agent', 'band', 'other');
create type payment_kind    as enum ('payment', 'tip');
create type paid_by         as enum ('singer', 'client', 'nr');
create type slot_kind       as enum ('song', 'set', 'tune');
create type call_outcome    as enum ('open', 'held', 'booked', 'lost', 'just_checking');
create type billing_cycle   as enum ('monthly', 'quarterly', 'yearly');

-- ───────────────────────── People ─────────────────────────
create table singers (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  color              text not null default '#2E3192',
  nr_pct             numeric(5,2) not null default 10,      -- NR fee % on the subtotal
  music_nr_default   boolean not null default false,        -- "NR fee includes music bookings" (default OFF)
  music_nr_pct       numeric(5,2) not null default 0,
  ot_rate            numeric(10,2),                         -- overtime rate
  ot_unit_minutes    int default 15,                        -- per 15 / 30 / 60 min
  billing            billing_cycle not null default 'monthly',
  business_name      text,                                  -- invoices go out in his / his corp's name
  business_address   text,
  payment_instructions text,
  invoice_prefix     text,
  next_invoice_no    int not null default 1001,
  w9_path            text,                                  -- signed W-9 PDF in private storage
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);

create table profiles (                                     -- one row per login
  id         uuid primary key references auth.users on delete cascade,
  full_name  text not null,
  role       user_role not null,
  singer_id  uuid references singers,                       -- set when role = singer
  created_at timestamptz not null default now(),
  check (role = 'office' or singer_id is not null)
);

create table contacts (
  id                     uuid primary key default gen_random_uuid(),
  kind                   contact_kind not null default 'client',
  name                   text not null,
  organization           text,
  role_tag               text,                              -- parent, couple, planner… (optional)
  phone                  text,
  phone2                 text,
  email                  text,
  address                text,
  default_commission_pct numeric(5,2),                      -- agents
  notes                  text,
  created_at             timestamptz not null default now()
);
create index contacts_name_idx  on contacts (lower(name));
create index contacts_phone_idx on contacts (phone);

-- Office-editable lists: event types, communities, regions (two levels), song categories…
create table lookup_values (
  id        uuid primary key default gen_random_uuid(),
  list      text not null,                                  -- 'event_type' | 'community' | 'region' | 'tag'
  value     text not null,
  parent    text,                                           -- region area for a neighborhood
  sort      int not null default 0,
  uses      int not null default 0,                         -- for "most-used" chips
  active    boolean not null default true,
  unique (list, value, parent)
);

create table venues (
  id            uuid primary key default gen_random_uuid(),
  name          text,                                       -- null = private home / outdoor
  address       text not null,
  region_area   text,
  region_sub    text,
  country       text default 'US',
  notes         text,                                       -- parking, load-in, sound…
  manager_name  text,
  manager_phone text,
  created_at    timestamptz not null default now()
);

-- ───────────────────────── The gig ─────────────────────────
create table gigs (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,                        -- default: client last name + event type
  status              gig_status not null default 'inquiry',
  event_date          date not null,
  hebrew_date         text,
  event_type          text not null,
  community           text,
  length              gig_length not null default 'full',
  with_chuppah        boolean not null default false,
  tags                text[] not null default '{}',

  client_id           uuid references contacts,
  day_of_contact_id   uuid references contacts,
  source              lead_source,
  agent_id            uuid references contacts,
  agent_commission_pct  numeric(5,2),
  agent_commission_flat numeric(10,2),

  chosson             text,
  kallah              text,
  honoree             text,                                 -- bar mitzvah boy etc.
  name_pronunciation  text,
  dont_announce_names boolean not null default false,

  venue_id            uuid references venues,
  travel              travel_kind not null default 'local',
  times               jsonb not null default '[]',          -- [{label:"Chuppah", at:"18:30"}]
  booked_end          time,
  actual_end          time,
  dress_code          text,
  singer_notes        text,

  is_package          boolean not null default false,       -- price includes musicians

  hold_since          date,
  hold_remind_days    int not null default 3,
  backup_contact_id   uuid references contacts,

  song_list_token     uuid not null default gen_random_uuid(),  -- the client's private link
  song_list_deadline  date,
  song_list_locked    boolean not null default false,
  song_list_sent_at   timestamptz,
  song_list_received_at timestamptz,

  cancelled_reason    text,
  deposit_outcome     text,                                 -- what happened to the deposit on cancel/move
  created_by          uuid references profiles,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index gigs_date_idx on gigs (event_date);

create table gig_singers (                                  -- one or more singers per gig, each with his fee
  gig_id          uuid references gigs on delete cascade,
  singer_id       uuid references singers,
  base_price      numeric(10,2),
  final_fee       numeric(10,2),                            -- agreed fee (can be typed over)
  overtime_amount numeric(10,2) not null default 0,
  nr_pct          numeric(5,2),                             -- copied from singer, editable per gig
  nr_music_on     boolean not null default false,
  nr_music_pct    numeric(5,2),
  primary key (gig_id, singer_id)
);

create table price_lines (                                  -- + chuppah, + travel, − discount, custom add-ons
  id        uuid primary key default gen_random_uuid(),
  gig_id    uuid not null references gigs on delete cascade,
  singer_id uuid references singers,
  label     text not null,
  amount    numeric(10,2) not null,
  at_time   text,
  sort      int not null default 0
);

create table rehearsals (
  id      uuid primary key default gen_random_uuid(),
  gig_id  uuid not null references gigs on delete cascade,
  on_date date not null,
  starts  time,
  ends    time,
  place   text,
  who     text,
  notes   text
);

create table gig_musicians (
  id          uuid primary key default gen_random_uuid(),
  gig_id      uuid not null references gigs on delete cascade,
  role        music_role not null,
  contact_id  uuid references contacts,
  name_text   text,                                         -- typed as a note when not saved yet
  instrument  text,
  size_note   text,                                         -- "8 pc", "6 boys"
  fee         numeric(10,2),
  booked      booked_by,
  paid        boolean not null default false,               -- package: singer paid this musician
  sort        int not null default 0
);

create table payments (
  id                   uuid primary key default gen_random_uuid(),
  gig_id               uuid not null references gigs on delete cascade,
  kind                 payment_kind not null default 'payment',
  amount               numeric(10,2) not null,
  paid_on              date,
  method               pay_method,
  received_by          money_holder not null default 'singer',
  received_contact_id  uuid references contacts,            -- which agent / band holds it
  passed_on            date,                                -- passed to singer
  passed_amount        numeric(10,2),
  proof_path           text,                                -- screenshot / check photo
  note                 text,
  created_by           uuid references profiles,
  created_at           timestamptz not null default now()
);

create table expenses (
  id      uuid primary key default gen_random_uuid(),
  gig_id  uuid not null references gigs on delete cascade,
  label   text not null,                                    -- flight, hotel, car…
  amount  numeric(10,2) not null,
  paid    paid_by not null default 'singer'
);

create table attachments (
  id         uuid primary key default gen_random_uuid(),
  gig_id     uuid not null references gigs on delete cascade,
  label      text not null,
  path       text not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Song list ─────────────────────────
create table song_slots (                                   -- moments + chuppah slots, in order
  id       uuid primary key default gen_random_uuid(),
  gig_id   uuid not null references gigs on delete cascade,
  moment   text not null,                                   -- 'chuppah', 'first_dance'…
  label    text not null,                                   -- 'Mi Adir'
  kind     slot_kind not null,
  hint     text,
  enabled  boolean not null default false,
  sort     int not null
);

create table song_items (
  id        uuid primary key default gen_random_uuid(),
  slot_id   uuid not null references song_slots on delete cascade,
  title     text not null,
  link      text,
  note      text,
  must_play boolean not null default false,
  sort      int not null default 0
);

create table dont_play (
  id     uuid primary key default gen_random_uuid(),
  gig_id uuid not null references gigs on delete cascade,
  text   text not null
);

-- ───────────────────────── Calls, invoices, statements, log ─────────────────────────
create table calls (                                        -- inquiries that aren't bookings
  id           uuid primary key default gen_random_uuid(),
  contact_id   uuid references contacts,
  caller_text  text,
  dates        date[] not null default '{}',
  singer_ids   uuid[] not null default '{}',
  note         text,
  follow_up_on date,
  outcome      call_outcome not null default 'open',
  lost_reason  text,
  gig_id       uuid references gigs,
  created_by   uuid references profiles,
  created_at   timestamptz not null default now()
);

create table invoices (
  id         uuid primary key default gen_random_uuid(),
  gig_id     uuid not null references gigs on delete cascade,
  singer_id  uuid not null references singers,
  number     text not null,
  lines      jsonb not null,                                -- only what the client should see
  status     text not null default 'draft',                 -- draft / sent / paid
  sent_at    timestamptz,
  pdf_path   text,
  created_at timestamptz not null default now()
);

create table nr_statements (
  id           uuid primary key default gen_random_uuid(),
  singer_id    uuid not null references singers,
  period_start date not null,
  period_end   date not null,
  amount       numeric(10,2) not null,
  status       text not null default 'open',                -- open / paid
  paid_on      date
);

create table activity_log (                                 -- nothing is hard-deleted; every change logged
  id      bigint generated always as identity primary key,
  gig_id  uuid references gigs on delete set null,
  actor   uuid references profiles,
  action  text not null,
  detail  jsonb,
  at      timestamptz not null default now()
);

-- ───────────────────────── Access rules ─────────────────────────
create or replace function is_office() returns boolean
  language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'office') $$;

create or replace function my_singer_id() returns uuid
  language sql stable security definer set search_path = public as
$$ select singer_id from profiles where id = auth.uid() $$;

create or replace function on_my_gig(g uuid) returns boolean
  language sql stable security definer set search_path = public as
$$ select exists (select 1 from gig_singers where gig_id = g and singer_id = my_singer_id()) $$;

do $$
declare t text;
begin
  foreach t in array array['singers','profiles','contacts','lookup_values','venues','gigs','gig_singers',
    'price_lines','rehearsals','gig_musicians','payments','expenses','attachments','song_slots',
    'song_items','dont_play','calls','invoices','nr_statements','activity_log']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy office_all on %I for all using (is_office()) with check (is_office())', t);
  end loop;
end $$;

-- Singers: read what they need
create policy me            on profiles      for select using (id = auth.uid());
create policy my_singer     on singers       for select using (id = my_singer_id());
create policy lists_read    on lookup_values for select using (auth.uid() is not null);
create policy venues_read   on venues        for select using (auth.uid() is not null);
create policy contacts_read on contacts      for select using (auth.uid() is not null);
create policy my_gigs       on gigs          for select using (on_my_gig(id));
create policy my_gig_rows   on gig_singers   for select using (singer_id = my_singer_id());
create policy my_statements on nr_statements for select using (singer_id = my_singer_id());
create policy my_invoices   on invoices      for select using (singer_id = my_singer_id());

-- Singers: see AND edit the working parts of their own gigs
do $$
declare t text;
begin
  foreach t in array array['rehearsals','gig_musicians','payments','expenses','attachments','song_slots','dont_play','price_lines']
  loop
    execute format('create policy singer_rw on %I for all using (on_my_gig(gig_id)) with check (on_my_gig(gig_id))', t);
  end loop;
end $$;
create policy singer_rw on song_items for all
  using (exists (select 1 from song_slots s where s.id = slot_id and on_my_gig(s.gig_id)))
  with check (exists (select 1 from song_slots s where s.id = slot_id and on_my_gig(s.gig_id)));

-- Singers may update their gig's times/notes/names — never the money or status
create policy singer_update_gig on gigs for update using (on_my_gig(id)) with check (on_my_gig(id));
create or replace function guard_singer_gig_edit() returns trigger language plpgsql as $$
begin
  if not is_office() then
    if new.status is distinct from old.status
       or new.agent_commission_pct is distinct from old.agent_commission_pct
       or new.agent_commission_flat is distinct from old.agent_commission_flat
       or new.is_package is distinct from old.is_package
       or new.client_id is distinct from old.client_id
       or new.agent_id is distinct from old.agent_id then
      raise exception 'Only the office can change status, money or client fields';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger gigs_guard before update on gigs for each row execute function guard_singer_gig_edit();

-- Singers can log an inquiry they got (as a call the office follows up)
create policy singer_calls on calls for insert with check (my_singer_id() = any(singer_ids));

-- Office-only notes live in their own table, so singers can never read them
create table gig_office_notes (
  gig_id uuid primary key references gigs on delete cascade,
  notes  text
);
alter table gig_office_notes enable row level security;
create policy office_all on gig_office_notes for all using (is_office()) with check (is_office());

-- ───────────────────────── Client song-list link (no login) ─────────────────────────
create or replace function client_song_list(token uuid) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'gig',   jsonb_build_object('title', g.title, 'date', g.event_date, 'locked', g.song_list_locked,
                                'deadline', g.song_list_deadline),
    'slots', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'moment', s.moment, 'label', s.label,
                 'kind', s.kind, 'hint', s.hint, 'enabled', s.enabled,
                 'items', coalesce((select jsonb_agg(jsonb_build_object('title', i.title, 'link', i.link, 'note', i.note) order by i.sort)
                                    from song_items i where i.slot_id = s.id), '[]'))
               order by s.sort) from song_slots s where s.gig_id = g.id), '[]'),
    'dont_play', coalesce((select jsonb_agg(d.text) from dont_play d where d.gig_id = g.id), '[]'))
  from gigs g where g.song_list_token = token and g.status <> 'cancelled';
$$;
grant execute on function client_song_list(uuid) to anon;
-- (save_client_song_list(token, payload) comes in the song-list step)
