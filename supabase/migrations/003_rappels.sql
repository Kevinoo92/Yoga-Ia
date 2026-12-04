-- ============================================================
-- Yogia : base de données, changement n° 3 — les rappels de pratique
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 001 et 002).
--
-- Deux tables :
-- - push_abonnements : les appareils qui ont accepté les notifications
--   (l'adresse d'envoi donnée par le navigateur, ses clés, le fuseau horaire
--   et les réglages des rappels) ;
-- - rappels_envois : l'historique des rappels envoyés (pour ne pas en
--   envoyer trop : un par jour au plus, de plus en plus espacés…).
-- ============================================================


-- ---------- 1. Les abonnements aux notifications ----------
create table if not exists public.push_abonnements (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    endpoint text not null unique,          -- l'adresse d'envoi, propre à ce navigateur
    p256dh text not null,                   -- la clé publique du navigateur (pour chiffrer)
    auth text not null,                     -- le secret d'authentification du navigateur
    fuseau text not null default 'UTC',     -- par exemple « Europe/Paris »
    preferences jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists push_abonnements_user_id_idx on public.push_abonnements (user_id);

alter table public.push_abonnements enable row level security;

create policy "Chacun lit ses abonnements" on public.push_abonnements
    for select using (auth.uid() = user_id);
create policy "Chacun ajoute ses abonnements" on public.push_abonnements
    for insert with check (auth.uid() = user_id);
create policy "Chacun modifie ses abonnements" on public.push_abonnements
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Chacun supprime ses abonnements" on public.push_abonnements
    for delete using (auth.uid() = user_id);


-- ---------- 2. L'historique des rappels envoyés ----------
-- Seule la fonction « envoyer-rappels » (avec la clé secrète) y écrit :
-- il n'y a donc pas de policy « insert ». Chacun peut lire son historique.
create table if not exists public.rappels_envois (
    id bigint generated always as identity primary key,
    user_id uuid not null references auth.users (id) on delete cascade,
    type text not null check (type in ('quotidien', 'serie', 'retour', 'test')),
    envoye_le timestamptz not null default now()
);

create index if not exists rappels_envois_user_date_idx on public.rappels_envois (user_id, envoye_le);

alter table public.rappels_envois enable row level security;

create policy "Chacun lit ses rappels" on public.rappels_envois
    for select using (auth.uid() = user_id);
