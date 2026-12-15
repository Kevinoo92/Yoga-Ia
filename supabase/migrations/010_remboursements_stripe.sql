-- ============================================================
-- Yogia : base de données, changement n° 10 — les remboursements Stripe
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 007 et 008).
--
-- Avec « Managed Payments », Stripe peut rembourser une personne lui-même. Pour reprendre
-- les bons crédits, on note chaque pack acheté. Rien ici n'est visible du navigateur.
-- ============================================================


-- ---------- 1. Les packs achetés sur le site ----------
create table if not exists public.stripe_achats (
    payment_intent text primary key,
    user_id uuid not null references auth.users (id) on delete cascade,
    credits integer not null check (credits > 0),
    credits_repris integer not null default 0,
    created_at timestamptz not null default now()
);

alter table public.stripe_achats enable row level security;


-- ---------- 2. Reprendre les crédits d'un pack remboursé ----------
-- « total » : combien de crédits doivent être repris EN TOUT. On ne reprend que ce qui
-- manque : deux messages pour le même remboursement n'enlèvent pas deux fois les crédits.
create or replace function public.rembourser_achat_stripe(paiement text, total integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
    achat public.stripe_achats;
    reste integer;
begin
    select * into achat from public.stripe_achats where payment_intent = paiement for update;
    if not found then
        return 0;
    end if;
    reste := least(total, achat.credits) - achat.credits_repris;
    if reste <= 0 then
        return 0;
    end if;
    insert into public.credits_mouvements (user_id, quantite, raison) values (achat.user_id, -reste, 'remboursement');
    update public.stripe_achats set credits_repris = credits_repris + reste where payment_intent = paiement;
    return reste;
end
$$;

-- Seulement pour l'Edge Function « webhook-stripe » (clé secrète).
revoke all on function public.rembourser_achat_stripe(text, integer) from public, anon, authenticated;
grant execute on function public.rembourser_achat_stripe(text, integer) to service_role;
