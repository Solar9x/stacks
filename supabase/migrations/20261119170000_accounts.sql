-- Divito accounts. The API uses the service role.
-- No policy and no grant for anon or authenticated, so the app cannot read password hashes.

create table public.app_users (
  id uuid primary key,
  username text not null,
  username_key text not null,
  display_name text not null,
  password_hash text not null,
  created_at timestamptz not null default now(),
  constraint app_users_username_key_unique unique (username_key)
);

alter table public.app_users enable row level security;

revoke all on table public.app_users from anon, authenticated;
