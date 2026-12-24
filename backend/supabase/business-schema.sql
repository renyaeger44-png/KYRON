-- KYRON BUSINESS — répertoire de solutions entrepreneuriales
-- À exécuter dans Supabase SQL Editor. Cette migration est indépendante de KYRON ORIGINALS.
-- Les propositions restent privées jusqu'à leur validation manuelle dans Supabase.

create table if not exists public.business_proposals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  sector text not null check (sector in ('Technologie','Agriculture','Éducation','Commerce','Artisanat','Services','Santé','Autre')),
  location text not null check (char_length(location) between 2 and 100),
  contact_email text not null check (char_length(contact_email) between 5 and 160),
  problem text not null check (char_length(problem) between 10 and 1200),
  solution text not null check (char_length(solution) between 20 and 2000),
  website text check (website is null or (char_length(website) <= 250 and website ~* '^https?://')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

create index if not exists business_proposals_status_created_idx
  on public.business_proposals(status, created_at desc);
create index if not exists business_proposals_owner_idx
  on public.business_proposals(owner_id);

alter table public.business_proposals enable row level security;

drop policy if exists "business public reads approved" on public.business_proposals;
create policy "business public reads approved"
on public.business_proposals for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "business owners read own proposals" on public.business_proposals;
create policy "business owners read own proposals"
on public.business_proposals for select
to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "business authenticated submit pending" on public.business_proposals;
create policy "business authenticated submit pending"
on public.business_proposals for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and status = 'pending'
  and reviewed_at is null
);

-- Aucune politique publique de modification ou de suppression n'est créée.
-- La validation se fait depuis le tableau de bord Supabase par le propriétaire autorisé.
-- Ne jamais exposer une clé service_role dans le navigateur.
