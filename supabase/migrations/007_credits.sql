-- ============================================================
-- Yogia : base de données, changement n° 7 — les crédits et l'abonnement
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 001 à 006).
--
-- Le modèle (décidé avec Kevin le 10 décembre 2026) :
-- - 20 crédits offerts à l'inscription, pour essayer ;
-- - une séance avec la caméra (Practice ou Alignment) coûte 3 crédits, un bilan
--   par IA (« AI feedback ») 3 crédits, un flow créé par IA 2 crédits ;
-- - l'abonnement Premium rend tout illimité ;
-- - plus tard : des packs de crédits et l'abonnement s'achètent dans l'appli
--   iPhone / Android (Apple, Google, par RevenueCat), qui écrira dans ces tables.
--
-- Sécurité : le navigateur peut LIRE ses propres lignes, mais jamais en écrire.
-- Les crédits ne bougent que par les fonctions ci-dessous (« security definer »),
-- qui comptent elles-mêmes le prix : personne ne peut se donner des crédits.
-- ============================================================


-- ---------- 1. Les mouvements de crédits (un « livre de comptes ») ----------
-- On ne garde jamais un solde modifiable : le solde est la somme des mouvements.
-- Ainsi on sait toujours d'où vient chaque crédit (bienvenue, achat, dépense…).
create table if not exists public.credits_mouvements (
    id bigint generated always as identity primary key,
    user_id uuid not null references auth.users (id) on delete cascade,
    quantite integer not null check (quantite <> 0),
    raison text not null check (raison in ('bienvenue', 'achat', 'camera', 'bilan-ia', 'flow-ia', 'cadeau', 'remboursement')),
    created_at timestamptz not null default now()
);

create index if not exists credits_mouvements_user_idx on public.credits_mouvements (user_id, created_at);

alter table public.credits_mouvements enable row level security;

create policy "Chacun lit ses crédits" on public.credits_mouvements
    for select using (auth.uid() = user_id);
-- Pas de policy insert / update / delete : seules les fonctions écrivent.


-- ---------- 2. L'abonnement Premium ----------
-- Une ligne par personne abonnée : jusqu'à quand, et d'où vient l'achat.
create table if not exists public.abonnements (
    user_id uuid primary key references auth.users (id) on delete cascade,
    actif_jusqu_au timestamptz not null,
    source text not null check (source in ('apple', 'google', 'stripe', 'test')),
    produit text,
    updated_at timestamptz not null default now()
);

alter table public.abonnements enable row level security;

create policy "Chacun lit son abonnement" on public.abonnements
    for select using (auth.uid() = user_id);


-- ---------- 3. Le prix de chaque action ----------
-- La même grille que COUTS_CREDITS dans credits.js (un test le vérifie côté appli).
create or replace function public.cout_credits(action text)
returns integer
language sql
immutable
as $$
    select case action
        when 'camera' then 3
        when 'bilan-ia' then 3
        when 'flow-ia' then 2
        else null
    end
$$;


-- ---------- 4. L'état d'une personne : son solde et son abonnement ----------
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
                           where user_id = uid and actif_jusqu_au > now())
    )
$$;

-- Pour l'appli : l'état de la personne connectée (et seulement elle).
create or replace function public.etat_credits()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
    select public.etat_credits_pour(auth.uid())
$$;


-- ---------- 5. Dépenser des crédits ----------
-- Renvoie { ok, solde, cout, premiumJusquAu } ou { ok: false, erreur: 'credits', solde, cout }.
-- Premium : rien n'est dépensé. Le verrou évite qu'un double clic dépense deux fois
-- le même dernier crédit.
create or replace function public.depenser_credits_pour(uid uuid, action text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    cout integer := public.cout_credits(action);
    solde integer;
    premium timestamptz;
begin
    if uid is null then
        return jsonb_build_object('ok', false, 'erreur', 'connexion');
    end if;
    if cout is null then
        raise exception 'Unknown action: %', action;
    end if;
    perform pg_advisory_xact_lock(hashtext(uid::text));
    select actif_jusqu_au into premium from public.abonnements
        where user_id = uid and actif_jusqu_au > now();
    select coalesce(sum(quantite), 0) into solde from public.credits_mouvements where user_id = uid;
    if premium is not null then
        return jsonb_build_object('ok', true, 'solde', solde, 'cout', 0, 'premiumJusquAu', premium);
    end if;
    if solde < cout then
        return jsonb_build_object('ok', false, 'erreur', 'credits', 'solde', solde, 'cout', cout);
    end if;
    insert into public.credits_mouvements (user_id, quantite, raison) values (uid, -cout, action);
    return jsonb_build_object('ok', true, 'solde', solde - cout, 'cout', cout, 'premiumJusquAu', null);
end
$$;

-- Pour l'appli : seulement la caméra. Les actions d'IA sont payées par les Edge
-- Functions elles-mêmes, après une réponse réussie (on ne paie pas une erreur).
create or replace function public.depenser_credits(action text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
    if action <> 'camera' then
        raise exception 'This action is paid on the server.';
    end if;
    return public.depenser_credits_pour(auth.uid(), action);
end
$$;


-- ---------- 6. Qui peut appeler quoi ----------
-- Par défaut, Postgres laisse tout le monde appeler une fonction : on referme.
revoke all on function public.etat_credits_pour(uuid) from public, anon, authenticated;
revoke all on function public.depenser_credits_pour(uuid, text) from public, anon, authenticated;
grant execute on function public.etat_credits_pour(uuid) to service_role;
grant execute on function public.depenser_credits_pour(uuid, text) to service_role;

revoke all on function public.etat_credits() from public, anon;
revoke all on function public.depenser_credits(text) from public, anon;
grant execute on function public.etat_credits() to authenticated;
grant execute on function public.depenser_credits(text) to authenticated;


-- ---------- 7. Les 20 crédits de bienvenue ----------
-- À la création du profil (donc de chaque nouveau compte).
create or replace function public.offrir_credits_bienvenue()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.credits_mouvements (user_id, quantite, raison) values (new.id, 20, 'bienvenue');
    return new;
end
$$;

drop trigger if exists credits_bienvenue on public.profiles;
create trigger credits_bienvenue
    after insert on public.profiles
    for each row execute function public.offrir_credits_bienvenue();

-- Les comptes qui existent déjà reçoivent aussi leurs 20 crédits (une seule fois).
insert into public.credits_mouvements (user_id, quantite, raison)
select p.id, 20, 'bienvenue' from public.profiles p
where not exists (
    select 1 from public.credits_mouvements m where m.user_id = p.id and m.raison = 'bienvenue'
);


-- ---------- Pour tester (à lancer à la main, jamais dans l'appli) ----------
-- Se donner 10 crédits (remplacer l'email) :
--   insert into public.credits_mouvements (user_id, quantite, raison)
--   select id, 10, 'cadeau' from auth.users where email = 'ton-email@exemple.com';
-- Se mettre Premium pendant 30 jours :
--   insert into public.abonnements (user_id, actif_jusqu_au, source)
--   select id, now() + interval '30 days', 'test' from auth.users where email = 'ton-email@exemple.com'
--   on conflict (user_id) do update set actif_jusqu_au = excluded.actif_jusqu_au, source = 'test';
