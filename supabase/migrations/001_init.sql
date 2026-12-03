-- ============================================================
-- Yogia : la base de données (version 1)
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois. Les prochaines modifications de la
-- base iront dans un nouveau fichier (002_…sql), pour garder l'historique.
--
-- Trois tables : profiles (le profil), flows (les flows créés), seances
-- (l'historique pour le Dashboard). Pour chacune, la sécurité « RLS »
-- (Row Level Security) garantit qu'un utilisateur ne voit et ne modifie
-- que SES lignes : auth.uid() est l'identifiant de la personne connectée.
-- ============================================================


-- ---------- 1. Les profils ----------
-- Une ligne par compte, avec le même identifiant que le compte Supabase.
create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    nom text not null default '' check (char_length(nom) <= 30),
    niveau text check (niveau in ('Beginner', 'Intermediate', 'Advanced')),
    created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Chacun lit son profil" on public.profiles
    for select using (auth.uid() = id);
create policy "Chacun modifie son profil" on public.profiles
    for update using (auth.uid() = id) with check (auth.uid() = id);
-- Pas de policy « insert » : c'est le déclencheur ci-dessous qui crée le profil.


-- ---------- 2. Les flows créés par chaque utilisateur ----------
create table if not exists public.flows (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    titre text not null check (char_length(titre) between 1 and 80),
    etapes jsonb not null default '[]'::jsonb,   -- la liste des étapes, comme dans l'appli
    created_at timestamptz not null default now()
);

create index if not exists flows_user_id_idx on public.flows (user_id);

alter table public.flows enable row level security;

create policy "Chacun lit ses flows" on public.flows
    for select using (auth.uid() = user_id);
create policy "Chacun ajoute ses flows" on public.flows
    for insert with check (auth.uid() = user_id);
create policy "Chacun modifie ses flows" on public.flows
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Chacun supprime ses flows" on public.flows
    for delete using (auth.uid() = user_id);


-- ---------- 3. Les séances (pour le Dashboard) ----------
create table if not exists public.seances (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    flow_id text,                                 -- un flow de base (« sun-a ») ou un id de flows
    titre text not null default '',
    secondes integer not null default 0 check (secondes >= 0),
    postures jsonb not null default '[]'::jsonb,  -- les ids des postures pratiquées
    date timestamptz not null default now()
);

create index if not exists seances_user_id_date_idx on public.seances (user_id, date);

alter table public.seances enable row level security;

create policy "Chacun lit ses séances" on public.seances
    for select using (auth.uid() = user_id);
create policy "Chacun ajoute ses séances" on public.seances
    for insert with check (auth.uid() = user_id);
create policy "Chacun supprime ses séances" on public.seances
    for delete using (auth.uid() = user_id);


-- ---------- 4. Le profil est créé tout seul à l'inscription ----------
-- Quand un compte est créé (table auth.users de Supabase), on ajoute sa
-- ligne dans profiles, avec le nom donné dans le formulaire d'inscription.
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
    insert into public.profiles (id, nom)
    values (new.id, left(coalesce(new.raw_user_meta_data ->> 'nom', ''), 30));
    return new;
end;
$$;

drop trigger if exists a_l_inscription on auth.users;
create trigger a_l_inscription
    after insert on auth.users
    for each row execute function public.creer_profil();
