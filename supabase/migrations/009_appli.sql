-- ============================================================
-- Yogia : base de données, changement n° 9 — l'appli iPhone / Android
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 008_stripe.sql).
-- Le site continue de marcher pareil, avant comme après.
-- ============================================================


-- ---------- 1. Les notifications de l'appli ----------
-- « web » : un navigateur (comme avant, avec ses deux clés) ; « apns » : l'appli iPhone ;
-- « fcm » : l'appli Android. Pour l'appli, « endpoint » est l'adresse donnée par Apple ou
-- Google, et il n'y a pas de clés.
alter table public.push_abonnements add column if not exists type text not null default 'web';
alter table public.push_abonnements alter column p256dh drop not null;
alter table public.push_abonnements alter column auth drop not null;

alter table public.push_abonnements drop constraint if exists push_abonnements_type_valide;
alter table public.push_abonnements add constraint push_abonnements_type_valide
    check (type in ('apns', 'fcm') or (type = 'web' and p256dh is not null and auth is not null));


-- ---------- 2. Les messages de RevenueCat déjà traités ----------
-- Pour ne jamais ajouter deux fois les mêmes crédits. Lue et écrite SEULEMENT par la
-- fonction « webhook-revenuecat » (clé secrète) : RLS activé, aucune policy.
create table if not exists public.revenuecat_evenements (
    id text primary key,
    type text not null,
    created_at timestamptz not null default now()
);

alter table public.revenuecat_evenements enable row level security;
