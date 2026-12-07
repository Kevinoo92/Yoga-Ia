-- ============================================================
-- Yogia : base de données, changement n° 5 — l'IA
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 001 à 004).
--
-- Une table : ia_utilisations, le compteur des créations par IA. Il sert à
-- limiter le nombre de flows créés par IA par personne et par jour (le coût
-- de l'IA se paie à chaque utilisation). On n'y garde PAS le texte de la
-- demande : seulement qui, quand et quoi.
-- Seule la fonction « creer-flow-ia » (avec la clé secrète) y écrit : il n'y a
-- donc pas de policy « insert ». Chacun peut lire ses propres lignes.
-- ============================================================

create table if not exists public.ia_utilisations (
    id bigint generated always as identity primary key,
    user_id uuid not null references auth.users (id) on delete cascade,
    type text not null check (type in ('flow')),
    created_at timestamptz not null default now()
);

create index if not exists ia_utilisations_user_date_idx on public.ia_utilisations (user_id, created_at);

alter table public.ia_utilisations enable row level security;

create policy "Chacun lit ses utilisations de l'IA" on public.ia_utilisations
    for select using (auth.uid() = user_id);
