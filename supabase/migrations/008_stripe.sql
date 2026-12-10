-- ============================================================
-- Yogia : base de données, changement n° 8 — les paiements Stripe (site web)
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 007_credits.sql).
--
-- Ces tables ne sont lues et écrites QUE par les Edge Functions « paiement-stripe »
-- et « webhook-stripe » (avec la clé secrète) : RLS activé, aucune policy, donc
-- le navigateur n'y a pas accès du tout. On n'y garde jamais de carte bancaire :
-- les cartes restent chez Stripe.
-- ============================================================


-- ---------- 1. Le lien entre un compte Yogia et son « client » Stripe ----------
create table if not exists public.stripe_clients (
    user_id uuid primary key references auth.users (id) on delete cascade,
    customer_id text not null unique,
    created_at timestamptz not null default now()
);

alter table public.stripe_clients enable row level security;


-- ---------- 2. Les messages de Stripe déjà traités ----------
-- Stripe peut envoyer deux fois le même message : on note son id pour ne jamais
-- ajouter deux fois les mêmes crédits.
create table if not exists public.stripe_evenements (
    id text primary key,
    type text not null,
    created_at timestamptz not null default now()
);

alter table public.stripe_evenements enable row level security;


-- ---------- 3. L'abonnement Stripe qui a activé Premium ----------
-- Pour qu'un vieil abonnement annulé n'éteigne pas un abonnement plus récent.
alter table public.abonnements add column if not exists reference text;
