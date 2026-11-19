-- Google sign-in. Password accounts keep a hash. Google accounts store only the Google subject.

alter table public.app_users alter column password_hash drop not null;

alter table public.app_users add column google_sub text;

create unique index app_users_google_sub on public.app_users (google_sub) where google_sub is not null;
