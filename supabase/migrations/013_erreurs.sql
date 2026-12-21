-- ============================================================
-- YogaVela : base de données, changement n° 13 — le suivi des erreurs
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- À lancer après 001 à 012. On peut la relancer sans danger.
--
-- Quand quelque chose casse dans l'appli, erreurs.js envoie une courte note technique
-- (version, page, message, fichier, type d'appareil). Jamais de compte, d'email, d'adresse
-- IP ni de texte écrit par la personne. La même erreur, le même jour = une seule ligne,
-- avec un compteur. Tout est effacé après 90 jours.
--
-- Pour voir les erreurs (SQL Editor) :
--   select jour, nombre, page, message, source, appareil, version
--   from public.erreurs_appli order by jour desc, nombre desc limit 50;
-- ============================================================

begin;

create table if not exists public.erreurs_appli (
    jour date not null default current_date,
    empreinte text not null,          -- reconnaît la même erreur
    version text not null,
    page text not null,
    message text not null,
    source text not null,
    appareil text not null,
    nombre integer not null default 1,
    derniere timestamptz not null default now(),
    primary key (jour, empreinte)
);

-- Personne ne lit ni n'écrit cette table depuis l'appli : seulement la fonction ci-dessous.
alter table public.erreurs_appli enable row level security;
revoke all on public.erreurs_appli from public, anon, authenticated;

create or replace function public.signaler_erreur(version text, page text, message text, source text, appareil text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    -- Des textes courts, quoi qu'on nous envoie.
    v text := left(coalesce(signaler_erreur.version, ''), 40);
    p text := left(coalesce(signaler_erreur.page, ''), 40);
    m text := left(coalesce(signaler_erreur.message, ''), 200);
    s text := left(coalesce(signaler_erreur.source, ''), 70);
    a text := left(coalesce(signaler_erreur.appareil, ''), 30);
    e text := md5(concat_ws('|', v, p, m, s, a));
begin
    if m = '' then return; end if;

    update public.erreurs_appli as t
        set nombre = least(t.nombre + 1, 1000000), derniere = now()
        where t.jour = current_date and t.empreinte = e;
    if found then return; end if;

    -- Le ménage, puis 300 erreurs différentes par jour au plus : personne ne peut remplir la base.
    delete from public.erreurs_appli as t where t.jour < current_date - 90;
    if (select count(*) from public.erreurs_appli as t where t.jour = current_date) >= 300 then return; end if;

    insert into public.erreurs_appli (empreinte, version, page, message, source, appareil)
        values (e, v, p, m, s, a)
        on conflict (jour, empreinte) do nothing;
end
$$;

revoke all on function public.signaler_erreur(text, text, text, text, text) from public;
grant execute on function public.signaler_erreur(text, text, text, text, text) to anon, authenticated;

commit;
