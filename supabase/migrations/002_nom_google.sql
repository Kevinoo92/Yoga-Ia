-- ============================================================
-- Yogia : base de données, changement n° 2
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 001_init.sql).
--
-- Pourquoi : avec « Continue with Google », Google donne le nom de la
-- personne dans « full_name » ou « name », et pas dans « nom » comme notre
-- inscription par email. On met donc à jour la fonction qui crée le profil,
-- pour qu'elle prenne le premier nom disponible.
-- (« create or replace » remplace l'ancienne version de la fonction : rien
-- n'est supprimé, et les profils existants ne changent pas.)
-- ============================================================

create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
    insert into public.profiles (id, nom)
    values (
        new.id,
        left(coalesce(
            new.raw_user_meta_data ->> 'nom',        -- inscription par email
            new.raw_user_meta_data ->> 'full_name',  -- Google
            new.raw_user_meta_data ->> 'name',       -- Google (autre nom du champ)
            ''
        ), 30)
    );
    return new;
end;
$$;
