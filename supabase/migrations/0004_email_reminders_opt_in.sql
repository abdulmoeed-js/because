-- Reminder emails start off. They go out only after the person turns them on (consent, as the privacy page says).
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id);
  insert into reminder_prefs (user_id, channel, enabled) values (new.id, 'email', false), (new.id, 'push', false);
  return new;
end $$;
alter table reminder_prefs alter column enabled set default false;

-- Nobody has opted in yet: accounts weren't open.
update reminder_prefs set enabled = false where channel = 'email' and opted_in_at is null;
