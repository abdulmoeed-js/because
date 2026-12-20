-- Because MVP schema. Every table is private to its owner via row-level security.

create type plan_tier as enum ('free', 'pro');
create type proof_kind as enum ('link', 'quote', 'screenshot', 'context');
create type proof_type as enum ('how_often', 'prevented', 'decision', 'their_words', 'reached');
create type reminder_channel as enum ('email', 'push', 'sms', 'whatsapp');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  role text,                       -- optional, user may skip
  seniority text,
  industry text,
  recap_weekday smallint not null default 5 check (recap_weekday between 0 and 6),
  recap_time time not null default '16:00',
  timezone text not null default 'UTC',
  review_month smallint check (review_month between 1 and 12),
  plan plan_tier not null default 'free',
  created_at timestamptz not null default now()
);

create table entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  did text not null check (char_length(did) between 1 and 500),
  result text check (char_length(result) <= 500),
  because_sentence text,
  original_text text,              -- what the user typed before translation or rewrite
  original_language text,
  proof_type proof_type,
  confidential boolean not null default false,
  tags text[] not null default '{}',
  logged_at timestamptz not null default now(),  -- immutable capture time
  updated_at timestamptz not null default now()
);
create index entries_user_logged on entries (user_id, logged_at desc);

create table proofs (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references entries on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  kind proof_kind not null,
  url text,
  quote text,
  speaker_role text,               -- role only, never a full name by default
  storage_path text,               -- screenshot in private bucket
  context_where text,
  context_seen_by text,
  occurred_at timestamptz,
  created_at timestamptz not null default now()
);

create table counters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  label text not null,
  position smallint not null default 0,
  archived boolean not null default false
);

create table counter_ticks (
  id bigserial primary key,
  counter_id uuid not null references counters on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  amount smallint not null default 1,
  ticked_at timestamptz not null default now()
);

create table reminder_prefs (
  user_id uuid not null references auth.users on delete cascade,
  channel reminder_channel not null,
  enabled boolean not null default true,
  opted_in_at timestamptz,         -- required before sms/whatsapp
  primary key (user_id, channel)
);

create table ai_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users on delete cascade,
  feature text not null,           -- because_sentence, fix_english, translate, role_pack
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_usd numeric(10,6) not null default 0,
  created_at timestamptz not null default now()
);

create table saved_filters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  query jsonb not null
);

-- Row-level security: owners only.
do $$
declare t text;
begin
  foreach t in array array['entries','proofs','counters','counter_ticks','reminder_prefs','ai_usage','saved_filters'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "%1$s_owner" on %1$I for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table profiles enable row level security;
create policy "profiles_owner" on profiles for all using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Free plan cannot enable SMS or WhatsApp reminders; both need an explicit opt-in time.
create or replace function enforce_reminder_rules() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.channel in ('sms','whatsapp') then
    if (select plan from profiles where id = new.user_id) <> 'pro' then
      raise exception 'SMS and WhatsApp reminders are part of Pro';
    end if;
    if new.enabled and new.opted_in_at is null then
      raise exception 'Opt-in required for SMS and WhatsApp';
    end if;
  end if;
  return new;
end $$;
create trigger reminder_rules before insert or update on reminder_prefs
  for each row execute function enforce_reminder_rules();

-- Keep capture time immutable so entries prove when they were written.
create or replace function keep_logged_at() returns trigger language plpgsql set search_path = public as $$
begin
  new.logged_at := old.logged_at;
  new.updated_at := now();
  return new;
end $$;
create trigger entries_keep_logged_at before update on entries
  for each row execute function keep_logged_at();

-- Create a profile row on sign-up.
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id);
  insert into reminder_prefs (user_id, channel, enabled) values (new.id, 'email', true), (new.id, 'push', false);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
