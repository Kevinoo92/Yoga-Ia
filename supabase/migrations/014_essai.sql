-- ============================================================
-- YogaVela : base de données, changement n° 14 — l'essai gratuit de Premium (version 41)
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- À lancer après 001 à 013. On peut la relancer sans danger.
--
-- Chaque nouveau compte reçoit 7 jours de Premium, sans carte bancaire : la caméra et
-- l'IA sont illimitées pendant 7 jours (avec les 20 crédits de bienvenue, qui restent
-- pour après). À la fin, rien n'est débité : on revient simplement aux crédits.
-- L'essai est une ligne de « abonnements » avec la source « essai » : tout ce qui
-- vérifie Premium (caméra, IA) le voit sans changement.
-- Un seul essai par compte. Un vrai abonnement (Stripe, Apple, Google) remplace la ligne.
-- APRÈS cette migration : redéployer « paiement-stripe » (pour qu'on puisse s'abonner
-- pendant l'essai : elle refusait un « deuxième » abonnement).
-- ============================================================

begin;

-- 1. La source « essai ».
alter table public.abonnements drop constraint if exists abonnements_source_check;
alter table public.abonnements add constraint abonnements_source_check
    check (source in ('apple', 'google', 'stripe', 'test', 'essai'));

-- 2. L'état d'une personne dit aussi si son Premium est un essai (l'appli affiche
--    « Free trial · 5 days left » ; « paiement-stripe » laisse s'abonner pendant l'essai).
create or replace function public.etat_credits_pour(uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
    select jsonb_build_object(
        'solde', coalesce((select sum(quantite) from public.credits_mouvements where user_id = uid), 0),
        'premiumJusquAu', (select actif_jusqu_au from public.abonnements
                           where user_id = uid and actif_jusqu_au > now()),
        'essai', coalesce((select source = 'essai' from public.abonnements
                           where user_id = uid and actif_jusqu_au > now()), false)
    )
$$;

-- 3. Les 7 jours offerts, à la création du profil (comme les 20 crédits de bienvenue).
--    « on conflict do nothing » : jamais à la place d'un vrai abonnement.
create or replace function public.offrir_essai_premium()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.abonnements (user_id, actif_jusqu_au, source, produit)
    values (new.id, now() + interval '7 days', 'essai', 'essai-7-jours')
    on conflict (user_id) do nothing;
    return new;
end
$$;

drop trigger if exists essai_premium on public.profiles;
create trigger essai_premium
    after insert on public.profiles
    for each row execute function public.offrir_essai_premium();

-- 4. Les comptes qui existent déjà et n'ont jamais eu d'abonnement reçoivent aussi leur essai.
insert into public.abonnements (user_id, actif_jusqu_au, source, produit)
select p.id, now() + interval '7 days', 'essai', 'essai-7-jours' from public.profiles p
where not exists (select 1 from public.abonnements a where a.user_id = p.id)
on conflict (user_id) do nothing;

commit;

-- ---------- Pour tester (à lancer à la main) ----------
-- Voir les essais en cours :
--   select user_id, actif_jusqu_au from public.abonnements where source = 'essai' and actif_jusqu_au > now();
-- Terminer son propre essai tout de suite (remplacer l'email) :
--   update public.abonnements set actif_jusqu_au = now()
--   where source = 'essai' and user_id = (select id from auth.users where email = 'ton-email@exemple.com');
