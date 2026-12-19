-- ============================================================
-- YogaVela : base de données, changement n° 12 — « Alignment Check-up »
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- À lancer après 001 à 011. On peut la relancer sans danger.
--
-- Un circuit (3 ou 4 postures à la suite devant la caméra) coûte 5 crédits ;
-- Premium : illimité (c'est depenser_credits_pour, migration 007, qui le décide).
-- Le bilan par IA de tout le check-up est compris, une fois par check-up payé : la fonction
-- « conseil-alignement-ia » le vérifie. Un bilan seul garde son prix (3 crédits).
-- ============================================================

begin;

-- 1. Le livre de comptes accepte la raison « circuit ».
alter table public.credits_mouvements drop constraint if exists credits_mouvements_raison_check;
alter table public.credits_mouvements add constraint credits_mouvements_raison_check
    check (raison in ('bienvenue', 'achat', 'camera', 'circuit', 'bilan-ia', 'flow-ia', 'cadeau', 'remboursement'));

-- 2. La grille de prix (la même que COUTS_CREDITS dans credits.js : un test le vérifie).
create or replace function public.cout_credits(action text)
returns integer
language sql
immutable
as $$
    select case action
        when 'camera' then 3
        when 'circuit' then 5
        when 'bilan-ia' then 3
        when 'flow-ia' then 2
        else null
    end
$$;

-- 3. L'appli peut payer la caméra et le circuit (l'IA reste payée par les Edge Functions).
-- « create or replace » garde les droits de la migration 007 (seulement les personnes connectées).
create or replace function public.depenser_credits(action text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
    if action is null or action not in ('camera', 'circuit') then
        raise exception 'This action is paid on the server.';
    end if;
    return public.depenser_credits_pour(auth.uid(), action);
end
$$;

-- 4. Le compteur de l'IA note aussi les bilans compris dans un check-up (type « circuit »).
alter table public.ia_utilisations drop constraint if exists ia_utilisations_type_check;
alter table public.ia_utilisations add constraint ia_utilisations_type_check
    check (type in ('flow', 'alignement', 'circuit'));

commit;
