-- ============================================================
-- YogaVela : base de données, changement n° 11 — l'historique d'alignement (version 33)
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois.
--
-- Seulement pour les personnes qui allument « Save it in my account too » dans
-- Progress → My alignment (éteint par défaut : sinon, tout reste sur l'appareil).
-- Une ligne = une vérification à la caméra d'une posture : une note de 0 à 100 et,
-- pour chaque règle, l'angle typique, le temps passé dans la zone et le sens de l'écart.
-- Seulement des chiffres : jamais d'image ni de vidéo.
-- Chacun ne voit, n'ajoute et n'efface QUE ses propres lignes (RLS).
-- Supprimer le compte efface tout (on delete cascade).
-- ============================================================

create table if not exists public.alignement_historique (
    id uuid primary key,
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    posture text not null check (char_length(posture) between 1 and 80),
    cree_le timestamptz not null,
    note smallint check (note between 0 and 100),
    echantillons smallint not null default 0 check (echantillons between 0 and 1000),
    -- [{ mesure, mediane, partOk, sens }] : une petite liste de chiffres (12 règles au plus)
    regles jsonb not null check (jsonb_typeof(regles) = 'array' and jsonb_array_length(regles) <= 12
        and pg_column_size(regles) < 4000),
    created_at timestamptz not null default now()
);

create index if not exists alignement_historique_user_idx on public.alignement_historique (user_id, cree_le);

alter table public.alignement_historique enable row level security;

drop policy if exists "alignement : lire le sien" on public.alignement_historique;
create policy "alignement : lire le sien" on public.alignement_historique
    for select using (auth.uid() = user_id);

drop policy if exists "alignement : ajouter le sien" on public.alignement_historique;
create policy "alignement : ajouter le sien" on public.alignement_historique
    for insert with check (auth.uid() = user_id);

drop policy if exists "alignement : effacer le sien" on public.alignement_historique;
create policy "alignement : effacer le sien" on public.alignement_historique
    for delete using (auth.uid() = user_id);

-- Pas de policy « update » : une vérification ne se modifie pas.
