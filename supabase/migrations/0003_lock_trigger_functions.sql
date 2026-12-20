-- Trigger-only functions must not be callable through the API (advisor 0028/0029).
revoke execute on function public.enforce_reminder_rules() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
