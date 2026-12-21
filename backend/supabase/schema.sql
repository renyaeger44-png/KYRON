-- KYRON ORIGINALS — fondation Supabase
-- À exécuter dans l'éditeur SQL du projet Supabase après création du projet.
-- IMPORTANT : définir l'unique propriétaire dans private.app_settings après son inscription.
-- Ne jamais placer de clé service_role dans le code du site.

create schema if not exists private;

create table if not exists private.app_settings (
  singleton boolean primary key default true check (singleton),
  owner_user_id uuid not null
);

-- La table privée reste inaccessible aux rôles applicatifs et bénéficie aussi de RLS.
alter table private.app_settings enable row level security;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'author' check (role in ('author','admin'))
);

create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  author_name text not null check (char_length(author_name) between 1 and 80),
  category text not null check (category in ('Roman','Manga','Webnovel','Nouvelle')),
  summary text not null check (char_length(summary) between 1 and 2000),
  excerpt text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists works_author_id_idx on public.works(author_id);
create index if not exists works_status_idx on public.works(status);

create or replace function private.is_owner()
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from private.app_settings s
    where s.singleton = true and s.owner_user_id = (select auth.uid())
  );
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer
set search_path = '' as $$
  select private.is_owner() or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
grant execute on function private.is_owner() to authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.works enable row level security;

drop policy if exists "profile read self or admin" on public.profiles;
create policy "profile read self or admin" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "profile update self display name" on public.profiles;
create policy "profile update self display name" on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()) and role = 'author');

drop policy if exists "approved works public read" on public.works;
create policy "approved works public read" on public.works
for select to anon, authenticated
using (status = 'approved' or author_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "authors submit own works" on public.works;
create policy "authors submit own works" on public.works
for insert to authenticated
with check (author_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);

drop policy if exists "authors edit own pending works" on public.works;
create policy "authors edit own pending works" on public.works
for update to authenticated
using (author_id = (select auth.uid()) and status = 'pending')
with check (author_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);

drop policy if exists "admins review works" on public.works;
create policy "admins review works" on public.works
for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- Le propriétaire est le seul à pouvoir promouvoir/rétrograder un administrateur.
-- Ces fonctions ne permettent jamais de modifier le propriétaire.
create or replace function public.grant_kyron_admin(target_user uuid)
returns void language plpgsql security definer
set search_path = '' as $$
begin
  if not private.is_owner() then
    raise exception 'Seul le propriétaire KYRON peut nommer un administrateur.';
  end if;
  if exists (select 1 from private.app_settings s where s.owner_user_id = target_user) then
    raise exception 'Le propriétaire ne peut pas être modifié comme administrateur.';
  end if;
  if not exists (select 1 from auth.users u where u.id = target_user) then
    raise exception 'Compte utilisateur introuvable.';
  end if;
  insert into public.profiles(id, role)
  values (target_user, 'admin')
  on conflict (id) do update set role = 'admin';
end;
$$;

create or replace function public.revoke_kyron_admin(target_user uuid)
returns void language plpgsql security definer
set search_path = '' as $$
begin
  if not private.is_owner() then
    raise exception 'Seul le propriétaire KYRON peut retirer un administrateur.';
  end if;
  if exists (select 1 from private.app_settings s where s.owner_user_id = target_user) then
    raise exception 'Le statut du propriétaire ne peut pas être retiré.';
  end if;
  update public.profiles set role = 'author'
  where id = target_user and role = 'admin';
end;
$$;

revoke all on function public.grant_kyron_admin(uuid) from public, anon;
revoke all on function public.revoke_kyron_admin(uuid) from public, anon;
grant execute on function public.grant_kyron_admin(uuid) to authenticated;
grant execute on function public.revoke_kyron_admin(uuid) to authenticated;

-- Créer automatiquement un profil auteur lors de l'inscription.
create or replace function public.handle_new_kyron_user()
returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.profiles(id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name',''), 'author')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_kyron on auth.users;
create trigger on_auth_user_created_kyron
after insert on auth.users
for each row execute procedure public.handle_new_kyron_user();

-- Après inscription du compte propriétaire, exécuter séparément :
-- insert into private.app_settings(singleton, owner_user_id)
-- values (true, 'REMPLACER-PAR-UUID-DU-COMPTE-PROPRIETAIRE');
