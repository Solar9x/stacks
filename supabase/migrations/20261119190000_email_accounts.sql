-- Email account creation. The address is stored only after the person opens the confirmation link.

alter table public.app_users add column if not exists email text;

alter table public.app_users add column if not exists email_key text;

create unique index if not exists app_users_email_key on public.app_users (email_key) where email_key is not null;
