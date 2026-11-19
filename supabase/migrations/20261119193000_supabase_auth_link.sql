-- Links a Supabase Auth user to the existing account row. The service role stays the only writer.

alter table public.app_users add column if not exists auth_user_id uuid;

create unique index if not exists app_users_auth_user_id on public.app_users (auth_user_id) where auth_user_id is not null;
