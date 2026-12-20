-- Sign-up slice: one private backup document per person, plus what the reminder job needs.
-- The app keeps working on the device; the vault is a copy it merges with on sign-in and after changes.

create table vaults (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint vault_size check (pg_column_size(data) < 5 * 1024 * 1024)
);

alter table vaults enable row level security;
create policy "vaults_owner" on vaults for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function touch_vault() returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger vaults_touch before update on vaults for each row execute function touch_vault();

-- The reminder job sends at most one email per person per week (keyed by that week's Monday).
alter table profiles add column last_reminded_week date;

-- Index for the hourly reminder job.
create index reminder_prefs_enabled on reminder_prefs (channel) where enabled;

-- Foreign-key indexes (advisor: unindexed foreign keys).
create index proofs_entry on proofs (entry_id);
create index proofs_user on proofs (user_id);
create index counters_user on counters (user_id);
create index counter_ticks_counter on counter_ticks (counter_id);
create index counter_ticks_user on counter_ticks (user_id);
create index ai_usage_user on ai_usage (user_id);
create index saved_filters_user on saved_filters (user_id);

-- People may edit their own settings, but never their plan or the reminder bookkeeping.
revoke insert, update, delete on profiles from anon, authenticated;
grant update (display_name, role, seniority, industry, recap_weekday, recap_time, timezone, review_month)
  on profiles to authenticated;

-- AI usage is written by the server only, so the free cap can't be reset from the browser.
revoke insert, update, delete on ai_usage from anon, authenticated;
