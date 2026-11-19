-- The placement quiz lives on the account, so a new server instance does not ask again.

alter table public.app_users add column if not exists onboarded boolean not null default false;
alter table public.app_users add column if not exists start_level smallint not null default 1;

alter table public.app_users drop constraint if exists app_users_start_level_check;
alter table public.app_users add constraint app_users_start_level_check check (start_level in (1, 2, 3));

-- Accounts that already existed finished the quiz before this column was stored.
update public.app_users set onboarded = true where onboarded = false;
